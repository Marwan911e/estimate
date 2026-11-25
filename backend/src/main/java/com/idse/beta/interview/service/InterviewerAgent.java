package com.idse.beta.interview.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.idse.beta.llm.LlmClient;
import com.idse.beta.llm.LlmClient.LlmRequest;
import com.idse.beta.llm.LlmMessage;
import com.idse.beta.llm.LlmUnavailableException;

/**
 * Agent 1 of the dual-agent model: the interviewer of a Drill. It sees the dialogue and how to ask
 * questions about one technology, and nothing about how answers are graded (the evaluator's rubric).
 * It answers in JSON, so the server gets the question, its expected depth and its difficulty.
 */
@Component
class InterviewerAgent {

    enum Action {
        ASK,
        REPEAT,
        DONE
    }

    /** The interviewer's decision. For ASK and REPEAT, the question with its depth and difficulty. */
    record Reply(Action action, String question, String depth, String difficulty) {
    }

    private static final String KICKOFF = "Hello, I am ready to start the Drill.";
    private static final String DEFAULT_DEPTH = "a short explanation";

    private final LlmClient llmClient;
    private final ObjectMapper json;
    private final String model;
    private final String prompt = load();

    InterviewerAgent(LlmClient llmClient, ObjectMapper json, @Value("${interview.interviewer-model}") String model) {
        this.llmClient = llmClient;
        this.json = json;
        this.model = model;
    }

    /**
     * Asks for the next step. {@code conversation} ends with the open question's answer (or is empty
     * to get question 1). Without {@code mayRepeat} the last message counts, whatever it says.
     */
    Reply ask(Drill drill, List<InterviewMessage> conversation, boolean lastWasPass, boolean mayRepeat) {
        int answered = (int) conversation.stream().filter(m -> m.role() == InterviewMessage.Role.CANDIDATE).count();

        List<LlmMessage> messages = new ArrayList<>();
        messages.add(LlmMessage.system(systemPrompt(drill) + "\n\n" + progressNote(answered, drill.total(), lastWasPass, mayRepeat)));
        messages.add(LlmMessage.user(KICKOFF));
        for (InterviewMessage message : conversation) {
            messages.add(message.role() == InterviewMessage.Role.INTERVIEWER
                    ? LlmMessage.assistant(message.content())
                    : LlmMessage.user(InterviewRules.untrusted(message.content())));
        }

        // One retry with a correction when the reply breaks the flow (e.g. DONE too early, no question).
        for (int attempt = 1; ; attempt++) {
            String raw;
            try {
                raw = llmClient.chat(LlmRequest.json(model, messages));
            } catch (LlmUnavailableException e) {
                throw new InterviewUnavailableException(e.getMessage(), e);
            }
            try {
                Reply reply = parse(raw);
                if (!mayRepeat && attempt == 1 && answered > 0 && reply.action() == Action.REPEAT) {
                    throw new InvalidReplyException("REPEAT is not allowed any more, the last message counts as the answer.");
                }
                if (leaksPrompt(reply.question())) {
                    throw new InvalidReplyException("the question repeats your instructions. Ask a normal question about "
                            + drill.technology() + ".");
                }
                return normalize(reply, answered, drill.total(), lastWasPass || !mayRepeat);
            } catch (InvalidReplyException e) {
                if (attempt == 2) {
                    throw new InterviewUnavailableException("The interviewer gave an invalid reply. Please try again.", e);
                }
                messages.add(LlmMessage.assistant(raw));
                messages.add(LlmMessage.system("Your last reply was invalid: " + e.getMessage()
                        + " Reply again with the JSON object only."));
            }
        }
    }

    /** The model's reply does not fit the Drill. */
    static class InvalidReplyException extends RuntimeException {
        InvalidReplyException(String message) {
            super(message);
        }
    }

    /** The Drill the interviewer works on. */
    record Drill(String technology, String goalRole, String goalLevel, int total, List<String> scenarios) {
    }

    String systemPrompt(Drill drill) {
        return prompt.replace("{{TOTAL}}", String.valueOf(drill.total()))
                .replace("{{TECHNOLOGY}}", drill.technology())
                .replace("{{GOAL_ROLE}}", drill.goalRole())
                .replace("{{GOAL_LEVEL}}", drill.goalLevel())
                .replace("{{SCENARIOS}}", scenarios(drill.scenarios()));
    }

    /** Optional starting scenarios from the template (trusted team content, not candidate input). */
    private static String scenarios(List<String> scenarios) {
        if (scenarios.isEmpty()) {
            return "";
        }
        return "## Starting scenarios\n\nFor question 1 you may build on one of these scenarios:\n"
                + scenarios.stream().map(s -> "- " + s.replace('\n', ' ')).collect(java.util.stream.Collectors.joining("\n"))
                + "\n";
    }

    /** True if a reply quotes the hidden prompt (the canary line, or its opening sentence). */
    static boolean leaksPrompt(String text) {
        String lower = text == null ? "" : text.toLowerCase();
        return lower.contains(InterviewRules.PROMPT_CANARY.toLowerCase())
                || lower.contains("you are the interviewer of \"estimate\"");
    }

    private Reply parse(String raw) {
        try {
            JsonNode node = json.readTree(raw.strip().replaceFirst("^```[a-zA-Z]*\\s*", "").replaceFirst("\\s*```$", ""));
            Action action;
            try {
                action = Action.valueOf(node.path("action").asText("ASK").toUpperCase());
            } catch (IllegalArgumentException e) {
                action = Action.ASK;
            }
            return new Reply(action, node.path("question").asText(""), node.path("depth").asText(""),
                    node.path("difficulty").asText(""));
        } catch (IOException e) {
            // Not JSON: use the text as the question rather than failing the candidate's turn.
            return new Reply(Action.ASK, raw.strip(), "", "");
        }
    }

    /** The server owns the flow: the model's action is only accepted where it makes sense. */
    private static Reply normalize(Reply r, int answered, int total, boolean lastCounts) {
        Action action = r.action();
        if (answered == 0 || (lastCounts && action == Action.REPEAT)) {
            action = Action.ASK; // nothing to repeat; a Pass, or a message without a spare turn left, counts
        }
        if (answered == total && action == Action.ASK) {
            action = Action.DONE; // the Drill has a fixed length
        }
        if (action == Action.DONE) {
            if (answered < total) {
                throw new InvalidReplyException("the Drill is not over, ask question " + (answered + 1) + " of " + total
                        + " with action ASK.");
            }
            return new Reply(Action.DONE, "", "", "");
        }
        String question = r.question().strip();
        if (question.isEmpty()) {
            throw new InvalidReplyException("\"question\" is empty.");
        }
        if (question.length() > InterviewRules.MAX_QUESTION_CHARS) {
            question = question.substring(0, InterviewRules.MAX_QUESTION_CHARS);
        }
        String depth = InterviewRules.DEPTHS.contains(r.depth()) ? r.depth() : DEFAULT_DEPTH;
        String difficulty = InterviewRules.DIFFICULTIES.contains(r.difficulty()) ? r.difficulty() : "Junior";
        return new Reply(action, question, depth, difficulty);
    }

    private static String progressNote(int answered, int total, boolean passed, boolean mayRepeat) {
        if (answered == 0) {
            return "## Now\n\nAsk question 1 of " + total + " (action ASK).";
        }
        if (passed) {
            return "## Now\n\nThe candidate pressed Pass on question " + answered + ". It counts (not shown, not wrong). "
                    + "Ask question " + (answered + 1) + " of " + total + " (action ASK), an easier one.";
        }
        if (!mayRepeat) {
            String counts = "## Now\n\nThe candidate's last message counts as the answer to question " + answered
                    + ", whatever it says. Do not use REPEAT. ";
            return counts + (answered == total
                    ? "The Drill is over: use action DONE."
                    : "Ask question " + (answered + 1) + " of " + total + " (action ASK).");
        }
        String check = "## Now\n\nFirst check the candidate's last message. If it is not an answer to question "
                + answered + ", use action REPEAT and ask question " + answered + " again. ";
        if (answered == total) {
            return check + "Otherwise the Drill is over: use action DONE.";
        }
        return check + "Otherwise ask question " + (answered + 1) + " of " + total + " (action ASK).";
    }

    private static String load() {
        try {
            return new ClassPathResource("prompts/drill-interviewer.md").getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Interviewer prompt is missing", e);
        }
    }
}
