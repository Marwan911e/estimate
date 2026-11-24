package com.idse.beta.service.llm;

import java.util.List;

import com.idse.beta.dto.ChatMessage;

/**
 * Talks to a chat model. Behind an interface so tests use a fake and the provider can change
 * without touching the interview logic (ADR-005).
 */
public interface LlmClient {

    /** Sends the full conversation, including the system prompt, and returns the model's reply. */
    String chat(List<ChatMessage> messages);
}
