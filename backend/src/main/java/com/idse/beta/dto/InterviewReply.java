package com.idse.beta.dto;

/**
 * The interviewer's next message.
 *
 * @param reply          the next question, or the final evaluation when {@code finished}
 * @param questionNumber which question {@code reply} is (1-based); equals totalQuestions + 1 when finished
 * @param totalQuestions how many questions the interview has
 * @param finished       true when {@code reply} is the final evaluation
 */
public record InterviewReply(String reply, int questionNumber, int totalQuestions, boolean finished) {
}
