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
    String chat(LlmRequest request);

    /**
     * The longest this call may wait for the model. Callers that retry use it with {@link RequestBudget}, so a
     * retry that could not finish in time is skipped.
     */
    default java.time.Duration timeoutFor(LlmRequest request) {
        return java.time.Duration.ofSeconds(60);
    }

    /** One call to the model. */
    record LlmRequest(String model, List<LlmMessage> messages, boolean jsonOutput, int maxTokens) {

        public static final int DEFAULT_MAX_TOKENS = 1200;

        public LlmRequest(String model, List<LlmMessage> messages, boolean jsonOutput) {
            this(model, messages, jsonOutput, DEFAULT_MAX_TOKENS);
        }

        /** A JSON reply that may be longer than the default (for example a list of claims). */
        public static LlmRequest json(String model, List<LlmMessage> messages, int maxTokens) {
            return new LlmRequest(model, messages, true, maxTokens);
        }

        /** A normal chat reply from the given model (null = the default model). */
        public static LlmRequest text(String model, List<LlmMessage> messages) {
            return new LlmRequest(model, messages, false);
        }

        /** Asks the server to return one JSON object (OpenAI {@code response_format}). */
        public static LlmRequest json(String model, List<LlmMessage> messages) {
            return new LlmRequest(model, messages, true);
        }
    }
}
