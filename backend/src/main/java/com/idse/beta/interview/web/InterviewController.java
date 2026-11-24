package com.idse.beta.interview.web;

import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.idse.beta.interview.service.InterviewMessage;
import com.idse.beta.interview.service.InterviewService;
import com.idse.beta.interview.service.InterviewUnavailableException;
import com.idse.beta.interview.service.InvalidInterviewException;
import com.idse.beta.interview.service.TopicCatalog;

/** HTTP entry point of the interview feature. Maps JSON records to the service and back. */
@RestController
@RequestMapping("/api/interview")
public class InterviewController {

    private static final Logger log = LoggerFactory.getLogger(InterviewController.class);

    private final InterviewService interviewService;

    public InterviewController(InterviewService interviewService) {
        this.interviewService = interviewService;
    }

    /**
     * Send the chosen topics, the question count and the visible conversation (empty to start),
     * and get the next question or the final evaluation.
     */
    @PostMapping
    public InterviewReply next(@RequestBody InterviewRequest request) {
        List<InterviewMessage> messages = request.messages() == null
                ? List.of()
                : request.messages().stream().map(InterviewController::toMessage).toList();
        return InterviewReply.from(interviewService.next(request.topics(), request.questionCount(), messages));
    }

    /** The topics that can be assessed, grouped by area. Typed topics must match one of them. */
    @GetMapping("/topics")
    public List<TopicArea> topics() {
        return TopicCatalog.byArea().entrySet().stream()
                .map(area -> new TopicArea(area.getKey(), area.getValue().stream()
                        .map(t -> new TopicArea.Item(t.name(), t.featured(), t.aliases()))
                        .toList()))
                .toList();
    }

    /** Only "assistant" and "user" are accepted, so a browser can never send a system message. */
    private static InterviewMessage toMessage(InterviewRequest.Message message) {
        if (message == null || message.role() == null) {
            throw new InvalidInterviewException("Every message needs a role.");
        }
        return switch (message.role()) {
            case "assistant" -> InterviewMessage.question(message.content());
            case "user" -> InterviewMessage.answer(message.content());
            default -> throw new InvalidInterviewException("Messages must come from \"assistant\" or \"user\".");
        };
    }

    @ExceptionHandler(InvalidInterviewException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> badRequest(InvalidInterviewException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(InterviewUnavailableException.class)
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    public Map<String, String> unavailable(InterviewUnavailableException e) {
        log.warn("AI model call failed: {}", e.getMessage(), e.getCause());
        return Map.of("error", e.getMessage());
    }
}
