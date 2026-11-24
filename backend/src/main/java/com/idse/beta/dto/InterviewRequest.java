package com.idse.beta.dto;

import java.util.List;

/** The visible conversation so far. Empty to start a new interview. */
public record InterviewRequest(List<ChatMessage> messages) {
}
