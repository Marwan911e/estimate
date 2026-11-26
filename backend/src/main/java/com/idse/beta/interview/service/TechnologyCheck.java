package com.idse.beta.interview.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.idse.beta.config.ModelCallLimiter;
import com.idse.beta.llm.LlmClient;
import com.idse.beta.llm.LlmClient.LlmRequest;
import com.idse.beta.llm.LlmMessage;
import com.idse.beta.llm.LlmUnavailableException;

/**
 * Decides whether a typed name is a technology a Drill can assess: a catalog name or alias needs no model call;
 * any other name gets one model call. The closest catalog name ("Kaffk" → Kafka) is only the fallback suggestion
 * when the model does not know the name, so real technologies near a catalog name (Redux, Preact) still pass. Used by the name
 * check in the Goal picker and by every Drill start, so a Drill never runs on gibberish.
 */
@Component
public class TechnologyCheck {

    /** {@code name}: the canonical name when valid. {@code suggestion}: when not valid, the closest technology or null. */
    public record Result(boolean valid, String name, String suggestion) {
    }

    /** The model cannot check names right now (the endpoint answers 503). */
    public static class UnavailableException extends InterviewUnavailableException {
        UnavailableException(Throwable cause) {
            super("Can't check this name right now, try again.", cause);
        }
    }

    private static final int MAX_TOKENS = 200;

    private final LlmClient llmClient;
    private final ObjectMapper json;
    private final String model;
    private final ModelCallLimiter limiter;
    private final String prompt = load();

    TechnologyCheck(LlmClient llmClient, ObjectMapper json, @Value("${interview.interviewer-model}") String model,
            ModelCallLimiter limiter) {
        this.llmClient = llmClient;
        this.json = json;
        this.model = model;
        this.limiter = limiter;
    }

    /**
     * Checks a typed name.
     *
     * @throws InvalidInterviewException if the name is blank or has characters no technology name needs
     */
    public Result check(UUID userId, String raw) {
        String typed = InterviewRules.technology(raw); // catalog aliases come back as the catalog name
        if (TopicCatalog.resolve(typed).isPresent()) {
            return new Result(true, typed, null);
        }
        Optional<String> typo = TopicCatalog.closest(typed);
        limiter.check(userId); // burst limit: this calls the model
        JsonNode reply;
        try {
            String answer = llmClient.chat(LlmRequest.json(model,
                    List.of(LlmMessage.system(prompt), LlmMessage.user(InterviewRules.untrusted(typed))), MAX_TOKENS));
            reply = json.readTree(answer.strip().replaceFirst("^```[a-zA-Z]*\\s*", "").replaceFirst("\\s*```$", ""));
        } catch (LlmUnavailableException | JsonProcessingException e) {
            if (typo.isPresent()) {
                return new Result(false, null, typo.get()); // a catalog typo can still be answered without the model
            }
            throw new UnavailableException(e);
        }
        String name = technologyName(reply.path("name"));
        if (reply.path("real").asBoolean(false) && name != null) {
            return new Result(true, name, null);
        }
        String suggestion = technologyName(reply.path("suggestion"));
        if (suggestion == null || typed.equalsIgnoreCase(suggestion)) {
            suggestion = typo.orElse(null);
        }
        return new Result(false, null, suggestion);
    }

    /** The canonical name to drill, or a 400 with "Did you mean ...?" when the name is not a known technology. */
    String require(UUID userId, String raw) {
        Result result = check(userId, raw);
        if (result.valid()) {
            return result.name();
        }
        String typed = InterviewRules.technology(raw);
        throw new InvalidInterviewException("\"" + typed + "\" is not a technology we know."
                + (result.suggestion() == null ? "" : " Did you mean " + result.suggestion() + "?"));
    }

    /** A name from the model: the catalog name if it is one, else the name if it passes the custom-name rule, else null. */
    private static String technologyName(JsonNode node) {
        if (!node.isTextual()) {
            return null;
        }
        String name = node.asText().strip();
        return TopicCatalog.resolve(name).orElse(InterviewRules.isCustomName(name) ? name : null);
    }

    private static String load() {
        try {
            return new ClassPathResource("prompts/technology-check.md").getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException("Technology check prompt is missing", e);
        }
    }
}
