package com.idse.beta.interview.web;

import java.util.List;

/**
 * Request body of {@code POST /api/interview}.
 *
 * @param topics        what to assess, for example ["Java", "SQL"]; empty to let the interviewer
 *                      find the candidate's strongest area
 * @param questionCount how many questions the interview has (4, 6, 8 or 10); null for the default
 * @param messages      the visible conversation so far; empty to start
 */
public record InterviewRequest(List<String> topics, Integer questionCount, List<Message> messages) {

    /** One visible message. Role is "assistant" (interviewer) or "user" (candidate). */
    public record Message(String role, String content) {
    }
}
