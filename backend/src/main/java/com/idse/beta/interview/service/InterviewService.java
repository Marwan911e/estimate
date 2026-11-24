package com.idse.beta.interview.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import com.idse.beta.llm.LlmClient;
import com.idse.beta.llm.LlmMessage;
import com.idse.beta.llm.LlmUnavailableException;

/**
 * Runs the AI interview. The browser only ever sees the questions and answers: the assessment
 * prompt is built here, on the server, before the conversation is forwarded to the model.
 *
 * <p>Public contract of the interview feature. It reaches the model only through the llm
 * feature's {@link LlmClient}.
 *
 * <p>The candidate chooses what is assessed: a list of topics (for example "Java" or "SQL"), or no
 * topics, in which case the interviewer first finds the candidate's strongest area (ADR-007).
 *
 * <p>Prototype limitation: the conversation lives in the browser and is sent back on every
 * request, so the server checks its shape and the question cap but cannot prove that the
 * interviewer's earlier messages are genuine. ADR-005 proposes server-side sessions for that.
 */
@Service
public class InterviewService {

    public static final Set<Integer> QUESTION_COUNTS = Set.of(4, 6, 8, 10);
    public static final int DEFAULT_QUESTIONS = 6;
    public static final int MAX_TOPICS = 5;
    public static final int MAX_TOPIC_CHARS = 40;
    public static final int MAX_ANSWER_CHARS = 2000;
    public static final int MAX_QUESTION_CHARS = 4000;

    /**
     * Topic names are inserted into the hidden prompt, so they are restricted to characters that
     * technology names need (letters, digits, space and + # . / & ( ) -). That rules out line
     * breaks, quotes, braces and the prompt's own markers.
     */
    private static final Pattern TOPIC_PATTERN =
            Pattern.compile("[\\p{L}\\p{N}][\\p{L}\\p{N} +#./&()-]{0," + (MAX_TOPIC_CHARS - 1) + "}");

    private static final String KICKOFF = "Hello, I am ready to start the interview.";
    /** Written by the model (see interview-system.md) when the last message is not an answer. */
    static final String REPEAT_MARKER = "[REPEAT]";
    /** The answer the frontend sends when the candidate presses Skip. */
    public static final String SKIPPED_ANSWER = "(skipped)";

    private final LlmClient llmClient;
    private final String basePrompt;
    private final String discoveryFlow;
    private final String topicsFlow;
    private final String discoveryEvaluation;
    private final String topicsEvaluation;

    public InterviewService(LlmClient llmClient) {
        this.llmClient = llmClient;
        this.basePrompt = loadPrompt("interview-system.md");
        this.discoveryFlow = loadPrompt("flow-discovery.md");
        this.topicsFlow = loadPrompt("flow-topics.md");
        this.discoveryEvaluation = loadPrompt("evaluation-discovery.md");
        this.topicsEvaluation = loadPrompt("evaluation-topics.md");
    }

    /**
     * Returns the next question, or the final evaluation once all questions are answered.
     *
     * @param rawTopics     what to assess; empty or null to find the candidate's area
     * @param questionCount 4, 6, 8 or 10; null for the default
     * @param messages      the visible conversation so far; empty or null to start
     * @throws InvalidInterviewException     if the input breaks a rule
     * @throws InterviewUnavailableException if the model cannot answer
     */
    public InterviewStep next(List<String> rawTopics, Integer questionCount, List<InterviewMessage> messages) {
        List<String> topics = normalizeTopics(rawTopics);
        int total = questionCount(questionCount, topics);
        List<InterviewMessage> conversation = messages == null ? List.of() : messages;
        int answered = validate(conversation, total);
        boolean finished = answered == total;
        // A skipped question always counts, whatever the model says.
        boolean skipped = answered > 0 && SKIPPED_ANSWER.equals(conversation.get(conversation.size() - 1).content().strip());

        List<LlmMessage> forModel = new ArrayList<>();
        forModel.add(LlmMessage.system(systemPrompt(topics, total) + "\n\n" + progressNote(answered, total, skipped)));
        forModel.add(LlmMessage.user(KICKOFF));
        for (InterviewMessage message : conversation) {
            forModel.add(message.role() == InterviewMessage.Role.INTERVIEWER
                    ? LlmMessage.assistant(message.content())
                    : LlmMessage.user(message.content()));
        }

        String reply;
        try {
            reply = llmClient.chat(forModel);
        } catch (LlmUnavailableException e) {
            throw new InterviewUnavailableException(e.getMessage(), e);
        }

        // The model marks a last message that is not an answer with [REPEAT] and asks the same
        // question again. That message does not count: the question number stays the same.
        boolean repeated = answered > 0 && !skipped && reply.stripLeading().startsWith(REPEAT_MARKER);
        String text = reply.replace(REPEAT_MARKER, "").strip();
        if (repeated) {
            return new InterviewStep(text, answered, total, false, true);
        }
        return new InterviewStep(text, answered + 1, total, finished, false);
    }

    /** Builds the hidden prompt for the chosen topics, or for discovery when there are none. */
    String systemPrompt(List<String> topics, int total) {
        String flow;
        String evaluation;
        if (topics.isEmpty()) {
            int discovery = total / 2;
            flow = discoveryFlow
                    .replace("{{DISCOVERY}}", String.valueOf(discovery))
                    .replace("{{DEEP_START}}", String.valueOf(discovery + 1));
            evaluation = discoveryEvaluation;
        } else {
            flow = topicsFlow.replace("{{TOPICS}}", "- " + String.join("\n- ", topics));
            evaluation = topicsEvaluation;
        }
        return basePrompt
                .replace("{{FLOW}}", flow.strip())
                .replace("{{EVALUATION}}", evaluation.strip())
                .replace("{{TOTAL}}", String.valueOf(total));
    }

    /** Trims, checks and de-duplicates (ignoring case) the chosen topics, keeping their order. */
    static List<String> normalizeTopics(List<String> rawTopics) {
        if (rawTopics == null) {
            return List.of();
        }
        Map<String, String> unique = new LinkedHashMap<>();
        for (String raw : rawTopics) {
            String topic = raw == null ? "" : raw.strip().replaceAll(" {2,}", " ");
            if (!TOPIC_PATTERN.matcher(topic).matches()) {
                throw new InvalidInterviewException("Topics can have up to " + MAX_TOPIC_CHARS
                        + " characters: letters, digits, spaces and + # . / & ( ) -.");
            }
            // Only topics from the catalog: no random words, and the prompt gets the canonical name.
            String canonical = TopicCatalog.resolve(topic).orElseThrow(() -> new InvalidInterviewException(
                    "\"" + topic + "\" is not a topic we can assess. Choose one from the list."));
            unique.putIfAbsent(canonical.toLowerCase(Locale.ROOT), canonical);
        }
        if (unique.size() > MAX_TOPICS) {
            throw new InvalidInterviewException("Choose at most " + MAX_TOPICS + " topics.");
        }
        return List.copyOf(unique.values());
    }

    private static int questionCount(Integer requested, List<String> topics) {
        int total = requested == null ? DEFAULT_QUESTIONS : requested;
        if (!QUESTION_COUNTS.contains(total)) {
            throw new InvalidInterviewException("An interview has 4, 6, 8 or 10 questions.");
        }
        if (topics.size() > total) {
            throw new InvalidInterviewException("Choose at most " + total + " topics for " + total + " questions.");
        }
        return total;
    }

    /**
     * Checks that the conversation alternates interviewer question and candidate answer, ends with
     * an answer (or is empty) and stays within the limits. Returns the number of answers.
     */
    private static int validate(List<InterviewMessage> conversation, int total) {
        if (conversation.size() > total * 2) {
            throw new InvalidInterviewException("The interview has only " + total + " questions.");
        }
        if (conversation.size() % 2 != 0) {
            throw new InvalidInterviewException("Every question needs an answer before the next one.");
        }
        for (int i = 0; i < conversation.size(); i++) {
            InterviewMessage message = conversation.get(i);
            boolean isAnswer = i % 2 == 1;
            InterviewMessage.Role expected = isAnswer ? InterviewMessage.Role.CANDIDATE : InterviewMessage.Role.INTERVIEWER;
            if (message == null || message.role() != expected) {
                throw new InvalidInterviewException("Messages must alternate between question and answer.");
            }
            String content = message.content() == null ? "" : message.content();
            if (content.isBlank()) {
                throw new InvalidInterviewException("Answers cannot be empty. Write \"I don't know\" to skip.");
            }
            if (isAnswer && content.length() > MAX_ANSWER_CHARS) {
                throw new InvalidInterviewException("Answers can be at most " + MAX_ANSWER_CHARS + " characters.");
            }
            if (!isAnswer && content.length() > MAX_QUESTION_CHARS) {
                throw new InvalidInterviewException("A question is longer than the interviewer can write.");
            }
        }
        return conversation.size() / 2;
    }

    private static String progressNote(int answered, int total, boolean skipped) {
        if (answered == 0) {
            return "## Now\n\nAsk question 1 of " + total + ".";
        }
        if (skipped) {
            String counted = "## Now\n\nThe candidate pressed Skip on question " + answered
                    + ". It counts as answered (no knowledge shown). Do not ask it again and do not use "
                    + REPEAT_MARKER + ". ";
            return answered == total
                    ? counted + "All " + total + " questions are done: write the final evaluation now."
                    : counted + "Ask question " + (answered + 1) + " of " + total
                            + ", an easier one on the same or the next topic.";
        }
        String repeat = "First check the candidate's last message. If it is not an answer to question "
                + answered + ", reply with " + REPEAT_MARKER + " and ask question " + answered + " again. ";
        if (answered == total) {
            return "## Now\n\n" + repeat + "Otherwise the candidate has answered all " + total
                    + " questions: write the final evaluation now and do not ask another question.";
        }
        return "## Now\n\n" + repeat + "Otherwise ask question " + (answered + 1) + " of " + total + ".";
    }

    private static String loadPrompt(String name) {
        try {
            return new ClassPathResource("prompts/" + name).getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Interview prompt " + name + " is missing", e);
        }
    }
}
