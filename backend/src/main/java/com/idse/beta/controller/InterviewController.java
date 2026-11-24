package com.idse.beta.controller;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.idse.beta.dto.InterviewReply;
import com.idse.beta.dto.InterviewRequest;
import com.idse.beta.service.InterviewService;
import com.idse.beta.service.llm.LlmUnavailableException;

@RestController
@RequestMapping("/api/interview")
public class InterviewController {

    private static final Logger log = LoggerFactory.getLogger(InterviewController.class);

    private final InterviewService interviewService;

    public InterviewController(InterviewService interviewService) {
        this.interviewService = interviewService;
    }

    /** Send the visible conversation (empty to start) and get the next question or the evaluation. */
    @PostMapping
    public InterviewReply next(@RequestBody InterviewRequest request) {
        return interviewService.next(request.messages());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> badRequest(IllegalArgumentException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(LlmUnavailableException.class)
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    public Map<String, String> llmUnavailable(LlmUnavailableException e) {
        log.warn("AI model call failed: {}", e.getMessage(), e.getCause());
        return Map.of("error", e.getMessage());
    }
}
