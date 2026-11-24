package com.idse.beta.llm;

import java.util.List;

/**
 * Public contract of the llm feature: talks to a chat model. Other features depend only on this
 * interface, so tests use a fake and the provider can change in one place (ADR-005).
 */
public interface LlmClient {

    /**
     * Sends the full conversation, including the system prompt, and returns the model's reply.
     *
     * @throws LlmUnavailableException if the model cannot be reached or returns nothing usable
     */
    String chat(List<LlmMessage> messages);
}
