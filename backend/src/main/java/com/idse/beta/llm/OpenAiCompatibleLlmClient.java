package com.idse.beta.llm;

import java.net.SocketTimeoutException;
import java.time.Clock;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * Calls an OpenAI-compatible {@code /chat/completions} endpoint, such as the vLLM server that
 * hosts Qwen2.5 at FH Dortmund. Package-private: other features use {@link LlmClient}.
 *
 * <p>Timeouts: connecting may take 10 s. Reading the reply may take {@code llm.timeout-seconds} (55 s by default);
 * long replies (more tokens than the default limit, such as the Resume Report's claim list) get twice that. A
 * {@link LlmCircuitBreaker} makes calls fail at once while the server is down. What the user is told depends on
 * what went wrong: a slow model, an unreachable server and a server error read differently.
 */
@Component
class OpenAiCompatibleLlmClient implements LlmClient {

    private static final double TEMPERATURE = 0.4;
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);

    private final LlmProperties properties;
    private final RestClient restClient;
    private final RestClient slowRestClient;
    private final LlmCircuitBreaker breaker;

    @Autowired
    OpenAiCompatibleLlmClient(LlmProperties properties, RestClient.Builder builder, Clock clock) {
        this(properties, clientWithReadTimeout(builder, readTimeout(properties)), clientWithReadTimeout(builder, readTimeout(properties).multipliedBy(2)), clock);
    }

    /** For tests: the two HTTP clients are given. */
    OpenAiCompatibleLlmClient(LlmProperties properties, RestClient restClient, RestClient slowRestClient, Clock clock) {
        this.properties = properties;
        this.restClient = restClient;
        this.slowRestClient = slowRestClient;
        this.breaker = new LlmCircuitBreaker(clock);
    }

    private static Duration readTimeout(LlmProperties properties) {
        return Duration.ofSeconds(Math.max(properties.timeoutSeconds(), 10));
    }

    private static RestClient clientWithReadTimeout(RestClient.Builder builder, Duration readTimeout) {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT);
        factory.setReadTimeout(readTimeout);
        return builder.requestFactory(factory).build();
    }

    private boolean isLong(LlmRequest request) {
        return request.maxTokens() > LlmRequest.DEFAULT_MAX_TOKENS;
    }

    @Override
    public Duration timeoutFor(LlmRequest request) {
        return isLong(request) ? readTimeout(properties).multipliedBy(2) : readTimeout(properties);
    }

    @Override
    public String chat(LlmRequest request) {
        if (!properties.isConfigured()) {
            throw new LlmUnavailableException("The AI model is not configured. Set LLM_BASE_URL in .env.");
        }
        breaker.beforeCall();
        String model = request.model() == null || request.model().isBlank() ? properties.model() : request.model();
        Map<String, Object> body = new HashMap<>();
        body.put("model", model);
        body.put("messages", request.messages());
        body.put("temperature", request.jsonOutput() ? 0.0 : TEMPERATURE);
        body.put("max_tokens", request.maxTokens());
        if (request.jsonOutput()) {
            // vLLM and OpenAI: the reply must be a single JSON object.
            body.put("response_format", Map.of("type", "json_object"));
        }
        JsonNode response;
        try {
            response = (isLong(request) ? slowRestClient : restClient).post()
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
        } catch (RestClientResponseException e) {
            // The server answered with an error status. 5xx: the AI server has a problem. 4xx: our request was
            // rejected, which says nothing about the server being down. The body is not included: it could echo
            // the request, including the hidden prompt.
            if (e.getStatusCode().is5xxServerError()) {
                breaker.failure();
                throw new LlmUnavailableException("The AI model had a problem (HTTP " + e.getStatusCode().value()
                        + "). Please try again in a moment.", e);
            }
            breaker.success(); // the server is up and answering
            throw new LlmUnavailableException("The AI model rejected the request (HTTP " + e.getStatusCode().value() + ").", e);
        } catch (RestClientException e) {
            breaker.failure();
            if (isReadTimeout(e)) {
                throw new LlmUnavailableException("The AI model took too long to answer. Please try again.", e);
            }
            throw new LlmUnavailableException("The AI model could not be reached. Are you on the FH network or VPN?", e);
        }
        breaker.success();
        String content = response == null ? null : response.path("choices").path(0).path("message").path("content").asText(null);
        if (content == null || content.isBlank()) {
            throw new LlmUnavailableException("The AI model returned an empty reply.");
        }
        return content.trim();
    }

    /** The connection worked but the reply did not come in time. (A connect timeout means unreachable instead.) */
    private static boolean isReadTimeout(Throwable e) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof SocketTimeoutException && t.getMessage() != null && t.getMessage().toLowerCase().contains("read timed out")) {
                return true;
            }
        }
        return false;
    }
}
