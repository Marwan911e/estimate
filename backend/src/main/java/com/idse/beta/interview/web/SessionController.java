package com.idse.beta.interview.web;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.idse.beta.config.AuthenticatedUser;
import com.idse.beta.config.RateLimitExceededException;
import com.idse.beta.interview.service.DailyLimitReachedException;
import com.idse.beta.interview.service.InterviewService;
import com.idse.beta.interview.service.InterviewUnavailableException;
import com.idse.beta.interview.service.InvalidInterviewException;
import com.idse.beta.interview.service.SessionNotFoundException;
import com.idse.beta.interview.service.TopicCatalog;
import com.idse.beta.interview.service.TurnInProgressException;
import com.idse.beta.interview.web.SessionDtos.SessionResponse;
import com.idse.beta.interview.web.SessionDtos.StartRequest;
import com.idse.beta.interview.web.SessionDtos.TurnRequest;

/** HTTP entry point of the interview feature: Drills of the logged-in user. */
@RestController
@RequestMapping("/api")
public class SessionController {

    private static final Logger log = LoggerFactory.getLogger(SessionController.class);

    private final InterviewService interviews;

    public SessionController(InterviewService interviews) {
        this.interviews = interviews;
    }

    /** The technologies that can be drilled, grouped by area (= Goal role). */
    @GetMapping("/topics")
    public List<TopicArea> topics() {
        return TopicCatalog.byArea().entrySet().stream()
                .map(area -> new TopicArea(area.getKey(), area.getValue().stream()
                        .map(t -> new TopicArea.Item(t.name(), t.featured(), t.aliases()))
                        .toList()))
                .toList();
    }

    @PostMapping("/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionResponse start(@AuthenticationPrincipal AuthenticatedUser user, @RequestBody StartRequest body) {
        return SessionResponse.from(interviews.start(user.id(), body.technology(), body.questionCount()));
    }

    /** The Drill to restore after a reload; 204 when there is none. */
    @GetMapping("/sessions/current")
    public ResponseEntity<SessionResponse> current(@AuthenticationPrincipal AuthenticatedUser user) {
        return interviews.current(user.id())
                .map(v -> ResponseEntity.ok(SessionResponse.from(v)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/sessions/{id}")
    public SessionResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return SessionResponse.from(interviews.get(user.id(), id));
    }

    @PostMapping("/sessions/{id}/turn")
    public SessionResponse turn(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id, @RequestBody TurnRequest body) {
        return SessionResponse.from(interviews.answer(user.id(), id, body.answer(), body.pass()));
    }

    @PostMapping("/sessions/{id}/back")
    public SessionResponse back(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return SessionResponse.from(interviews.back(user.id(), id));
    }

    @PostMapping("/sessions/{id}/close")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void close(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        interviews.close(user.id(), id);
    }

    @ExceptionHandler(InvalidInterviewException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> badRequest(InvalidInterviewException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(RateLimitExceededException.class)
    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    public Map<String, String> tooFast(RateLimitExceededException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(TurnInProgressException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String, String> turnInProgress(TurnInProgressException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(DailyLimitReachedException.class)
    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    public Map<String, String> tooManyDrills(DailyLimitReachedException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(SessionNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, String> notFound(SessionNotFoundException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(InterviewUnavailableException.class)
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    public Map<String, String> unavailable(InterviewUnavailableException e) {
        log.warn("Interviewer model call failed: {}", e.getMessage(), e.getCause());
        return Map.of("error", e.getMessage());
    }
}
