package com.idse.beta.interview.web;

import com.idse.beta.interview.service.InterviewStep;

/**
 * Response body of {@code POST /api/interview}.
 *
 * @param reply          the next question, the same question again, or the final evaluation
 * @param questionNumber which question {@code reply} is (1-based); totalQuestions + 1 when finished
 * @param totalQuestions how many questions the interview has
 * @param finished       true when {@code reply} is the final evaluation
 * @param repeated       true when the last message was not an answer. The client must not send
 *                       that message and this reply back: the last question is still open.
 */
public record InterviewReply(String reply, int questionNumber, int totalQuestions, boolean finished, boolean repeated) {

    static InterviewReply from(InterviewStep step) {
        return new InterviewReply(step.reply(), step.questionNumber(), step.totalQuestions(), step.finished(),
                step.repeated());
    }
}
