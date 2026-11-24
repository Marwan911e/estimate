package com.idse.beta.dto;

/** One message of the interview. Role is "assistant" (interviewer) or "user" (candidate). */
public record ChatMessage(String role, String content) {

    public static final String SYSTEM = "system";
    public static final String ASSISTANT = "assistant";
    public static final String USER = "user";
}
