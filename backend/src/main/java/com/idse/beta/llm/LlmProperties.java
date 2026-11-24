package com.idse.beta.llm;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Connection settings for the AI model. Values come from environment variables, never code. */
@ConfigurationProperties(prefix = "llm")
public record LlmProperties(String baseUrl, String apiKey, String model, int timeoutSeconds) {

    public boolean isConfigured() {
        return baseUrl != null && !baseUrl.isBlank();
    }
}
