package com.idse.beta.service.llm;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.fasterxml.jackson.databind.JsonNode;
import com.idse.beta.config.LlmProperties;
import com.idse.beta.dto.ChatMessage;

/**
 * Calls an OpenAI-compatible {@code /chat/completions} endpoint, such as the vLLM server that
 * hosts Qwen2.5 at FH Dortmund.
 */
@Component
public class OpenAiCompatibleLlmClient implements LlmClient {

    private static final double TEMPERATURE = 0.4;
    private static final int MAX_TOKENS = 1200;

    private final LlmProperties properties;
    private final RestClient restClient;

    public OpenAiCompatibleLlmClient(LlmProperties properties, RestClient.Builder builder) {
        this.properties = properties;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(Math.max(properties.timeoutSeconds(), 10)));
        this.restClient = builder.requestFactory(factory).build();
    }

    @Override
    public String chat(List<ChatMessage> messages) {
        if (!properties.isConfigured()) {
            throw new LlmUnavailableException("The AI model is not configured. Set LLM_BASE_URL in .env.");
        }
        var body = Map.of(
                "model", properties.model(),
                "messages", messages,
                "temperature", TEMPERATURE,
                "max_tokens", MAX_TOKENS);
        try {
            JsonNode response = restClient.post()
                    .uri(properties.baseUrl().replaceAll("/+$", "") + "/chat/completions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .headers(h -> {
                        if (properties.apiKey() != null && !properties.apiKey().isBlank()) {
                            h.setBearerAuth(properties.apiKey());
                        }
                    })
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            String content = response == null ? null : response.path("choices").path(0).path("message").path("content").asText(null);
            if (content == null || content.isBlank()) {
                throw new LlmUnavailableException("The AI model returned an empty reply.");
            }
            return content.trim();
        } catch (RestClientException e) {
            // Do not include the response body: it could echo the request, including the hidden prompt.
            throw new LlmUnavailableException("The AI model could not be reached. Are you on the FH network or VPN?", e);
        }
    }
}
