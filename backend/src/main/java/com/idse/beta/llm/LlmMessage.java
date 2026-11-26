package com.idse.beta.llm;

/**
 * One chat message sent to the model, in the OpenAI chat format.
 * Part of the llm feature's public contract, together with {@link LlmClient}.
 */
public record LlmMessage(String role, String content) {

    public static LlmMessage system(String content) {
        return new LlmMessage("system", content);
    }

    public static LlmMessage user(String content) {
        return new LlmMessage("user", content);
    }

    public static LlmMessage assistant(String content) {
        return new LlmMessage("assistant", content);
    }
}
