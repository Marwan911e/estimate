package com.idse.beta.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import com.idse.beta.dto.ChatMessage;
import com.idse.beta.dto.InterviewReply;
import com.idse.beta.service.llm.LlmClient;

/**
 * Runs the AI interview. The browser only ever sees the questions and answers: the assessment
 * prompt is added here, on the server, before the conversation is forwarded to the model.
 *
 * <p>Prototype limitation: the conversation lives in the browser and is sent back on every
 * request, so the server checks its shape and the question cap but cannot prove that the
 * interviewer's earlier messages are genuine. ADR-005 proposes server-side sessions for that.
 */
@Service
public class InterviewService {

    public static final int TOTAL_QUESTIONS = 6;
    public static final int DISCOVERY_QUESTIONS = 3;
    public static final int MAX_ANSWER_CHARS = 2000;
    public static final int MAX_QUESTION_CHARS = 4000;

    private static final String KICKOFF = "Hello, I am ready to start the interview.";

    private final LlmClient llmClient;
    private final String systemPrompt;

    public InterviewService(LlmClient llmClient) {
        this.llmClient = llmClient;
        this.systemPrompt = loadPrompt()
                .replace("{{TOTAL}}", String.valueOf(TOTAL_QUESTIONS))
                .replace("{{DISCOVERY}}", String.valueOf(DISCOVERY_QUESTIONS))
                .replace("{{DEEP_START}}", String.valueOf(DISCOVERY_QUESTIONS + 1));
    }

    /** Returns the next question, or the final evaluation once all questions are answered. */
    public InterviewReply next(List<ChatMessage> visibleMessages) {
        List<ChatMessage> conversation = visibleMessages == null ? List.of() : visibleMessages;
        int answered = validate(conversation);
        boolean finished = answered == TOTAL_QUESTIONS;

        List<ChatMessage> forModel = new ArrayList<>();
        forModel.add(new ChatMessage(ChatMessage.SYSTEM, systemPrompt + "\n\n" + progressNote(answered)));
        forModel.add(new ChatMessage(ChatMessage.USER, KICKOFF));
        for (ChatMessage message : conversation) {
            // Copy only role and text, so nothing else from the browser reaches the model.
            forModel.add(new ChatMessage(message.role(), message.content()));
        }

        String reply = llmClient.chat(forModel);
        return new InterviewReply(reply, answered + 1, TOTAL_QUESTIONS, finished);
    }

    /**
     * Checks that the conversation alternates interviewer question and candidate answer, ends with
     * an answer (or is empty) and stays within the limits. Returns the number of answers.
     */
    private int validate(List<ChatMessage> conversation) {
        if (conversation.size() > TOTAL_QUESTIONS * 2) {
            throw new IllegalArgumentException("The interview has only " + TOTAL_QUESTIONS + " questions.");
        }
        if (conversation.size() % 2 != 0) {
            throw new IllegalArgumentException("Every question needs an answer before the next one.");
        }
        for (int i = 0; i < conversation.size(); i++) {
            ChatMessage message = conversation.get(i);
            boolean isAnswer = i % 2 == 1;
            String expectedRole = isAnswer ? ChatMessage.USER : ChatMessage.ASSISTANT;
            if (message == null || !expectedRole.equals(message.role())) {
                throw new IllegalArgumentException("Messages must alternate between question and answer.");
            }
            String content = message.content() == null ? "" : message.content();
            if (content.isBlank()) {
                throw new IllegalArgumentException("Answers cannot be empty. Write \"I don't know\" to skip.");
            }
            if (isAnswer && content.length() > MAX_ANSWER_CHARS) {
                throw new IllegalArgumentException("Answers can be at most " + MAX_ANSWER_CHARS + " characters.");
            }
            if (!isAnswer && content.length() > MAX_QUESTION_CHARS) {
                throw new IllegalArgumentException("A question is longer than the interviewer can write.");
            }
        }
        return conversation.size() / 2;
    }

    private static String progressNote(int answered) {
        if (answered == TOTAL_QUESTIONS) {
            return "## Now\n\nThe candidate has answered all " + TOTAL_QUESTIONS
                    + " questions. Write the final evaluation now. Do not ask another question.";
        }
        return "## Now\n\nThe candidate has answered " + answered + " of " + TOTAL_QUESTIONS
                + " questions. Ask question " + (answered + 1) + " of " + TOTAL_QUESTIONS + ".";
    }

    private static String loadPrompt() {
        try {
            return new ClassPathResource("prompts/interview-system.md").getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Interview prompt is missing", e);
        }
    }
}
