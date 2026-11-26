package com.idse.beta.interview.service;

import java.util.List;
import java.util.UUID;

/**
 * Published when the last question of a Drill is answered. Part of the interview feature's public
 * contract: the evaluation feature listens to it and never reads the interview's tables itself.
 *
 * @param technology the one technology of the Drill
 * @param goalLevel  the level the user's Goal needs for it (PDR-003: the Goal level, until a rubric exists)
 * @param answers    every question and its counted answer, in order
 */
public record InterviewFinishedEvent(
        UUID sessionId,
        String ownerId,
        String technology,
        String goalRole,
        String goalLevel,
        int questionCount,
        List<AnsweredQuestion> answers) {

    /**
     * One question and the answer that counted. {@code passed}: the candidate pressed Pass. {@code options}: the
     * options of a choice question (the answer is the option picked), null for a written question.
     */
    public record AnsweredQuestion(int number, String question, String depth, String difficulty, String answer, boolean passed,
            List<String> options) {
    }
}
