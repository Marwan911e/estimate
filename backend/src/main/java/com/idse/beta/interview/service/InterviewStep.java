package com.idse.beta.interview.service;

/**
 * Result of one interview step.
 *
 * @param reply          the next question, the same question again, or the final evaluation
 * @param questionNumber which question {@code reply} is (1-based); totalQuestions + 1 when finished
 * @param totalQuestions how many questions the interview has
 * @param finished       true when {@code reply} is the final evaluation
 * @param repeated       true when the last message was not an answer: it does not count, and
 *                       {@code reply} asks the same question again
 */
public record InterviewStep(String reply, int questionNumber, int totalQuestions, boolean finished, boolean repeated) {
}
