package com.idse.beta.interview.service;

/** One visible message of the interview: a question from the interviewer or an answer. */
public record InterviewMessage(Role role, String content) {

    public enum Role {
        INTERVIEWER,
        CANDIDATE
    }

    public static InterviewMessage question(String content) {
        return new InterviewMessage(Role.INTERVIEWER, content);
    }

    public static InterviewMessage answer(String content) {
        return new InterviewMessage(Role.CANDIDATE, content);
    }
}
