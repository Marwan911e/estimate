package com.idse.beta.interview.service;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * A Drill as the candidate may see it. Never contains the hidden prompts or the rubric.
 *
 * @param technology     the one technology of the Drill
 * @param goalLevel      the level the Goal needs for it
 * @param questionNumber the open question (1-based); questionCount + 1 when finished
 * @param answered       how many questions count as answered (a Pass counts)
 * @param draft          the withdrawn answer after "Previous question", to edit; otherwise empty
 * @param startedAt      when the Drill started
 */
public record SessionView(
        UUID id,
        String technology,
        String goalRole,
        String goalLevel,
        int questionCount,
        Status status,
        int questionNumber,
        int answered,
        List<ShownMessage> messages,
        String draft,
        OffsetDateTime startedAt) {

    public enum Status {
        ACTIVE,
        FINISHED,
        CLOSED
    }

    public enum Role {
        INTERVIEWER,
        CANDIDATE
    }

    /**
     * One message in the chat.
     *
     * @param questionNumber the question this message belongs to
     * @param depth          for questions: how detailed the answer should be; otherwise null
     * @param difficulty     for questions: Junior, Mid-level or Senior; otherwise null
     * @param counted        false for a candidate message that was not an answer
     * @param passed         true when the candidate pressed Pass
     * @param options        for choice questions: the options to pick from; otherwise null
     * @param note           for a repeated question: the interviewer's remark on the last message; otherwise null
     * @param forced         true for an answer that counted only because the question could not be asked again
     */
    public record ShownMessage(Role role, int questionNumber, String content, String depth, String difficulty,
            boolean counted, boolean passed, List<String> options, String note, boolean forced) {
    }
}
