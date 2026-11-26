package com.idse.beta.evaluation.service;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.idse.beta.evaluation.repository.EvaluationEntity;
import com.idse.beta.evaluation.repository.EvaluationRepository;
import com.idse.beta.interview.service.InterviewFinishedEvent;
import com.idse.beta.interview.service.InterviewService;

/**
 * Public contract of the evaluation feature. Listens for finished interviews and grades them with
 * the {@link EvaluatorAgent}, asynchronously, so the candidate's last answer returns at once.
 * It never reads the interview's tables: everything it needs comes in the event.
 */
@Service
public class EvaluationService {

    private static final Logger log = LoggerFactory.getLogger(EvaluationService.class);

    private final EvaluationRepository evaluations;
    private final EvaluatorAgent evaluator;
    private final ObjectMapper json;
    private final InterviewService interviews;
    private final Clock clock;

    EvaluationService(EvaluationRepository evaluations, EvaluatorAgent evaluator, ObjectMapper json, InterviewService interviews, Clock clock) {
        this.evaluations = evaluations;
        this.evaluator = evaluator;
        this.json = json;
        this.interviews = interviews;
        this.clock = clock;
    }

    /** Runs inside the interview's transaction: the PENDING row exists as soon as the interview is finished. */
    @EventListener
    public void register(InterviewFinishedEvent interview) {
        evaluations.save(new EvaluationEntity(interview.sessionId(), interview.ownerId(), interview.technology(),
                interview.goalRole(), evaluator.model(), now()));
    }

    /** Runs after the interview is committed, on a background thread. */
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void evaluate(InterviewFinishedEvent interview) {
        EvaluationEntity entity = evaluations.findById(interview.sessionId()).orElse(null);
        if (entity == null) {
            return; // the account was deleted while the evaluator was working: nothing to store
        }
        try {
            EvaluationResult result = evaluator.evaluate(interview);
            entity.done(json.writeValueAsString(result), now());
        } catch (EvaluatorAgent.EvaluationFailedException e) {
            log.warn("Evaluation of {} failed: {}", interview.sessionId(), e.getMessage());
            entity.failed(e.getMessage(), now());
        } catch (JsonProcessingException e) {
            entity.failed("The result could not be stored.", now());
        }
        evaluations.save(entity);
    }

    /** Evaluations that stay PENDING longer than this lost their background job (e.g. the server restarted). */
    static final Duration STALE_AFTER = Duration.ofMinutes(10);

    /** On startup: a PENDING evaluation older than ten minutes cannot be running any more. */
    @EventListener(ApplicationReadyEvent.class)
    public void failStaleOnStartup() {
        int n = failStale(STALE_AFTER);
        if (n > 0) {
            log.warn("Marked {} stale evaluations as failed", n);
        }
    }

    /** Marks PENDING evaluations requested more than {@code olderThan} ago as FAILED, so the user can retry. */
    @Transactional
    public int failStale(Duration olderThan) {
        var stale = evaluations.findByStatusAndRequestedAtBefore(EvaluationEntity.Status.PENDING, now().minus(olderThan));
        stale.forEach(e -> e.failed("The evaluation was interrupted. Please retry.", now()));
        evaluations.saveAll(stale);
        return stale.size();
    }

    /**
     * Grades a failed evaluation again from the stored transcript. Empty when it is not this user's;
     * {@link EvaluationNotRetryableException} unless it is FAILED.
     */
    @Transactional
    public Optional<EvaluationView> retry(UUID userId, UUID sessionId) {
        var entity = evaluations.findById(sessionId).filter(e -> e.getOwnerId().equals(userId.toString()));
        if (entity.isEmpty()) {
            return Optional.empty();
        }
        if (entity.get().getStatus() != EvaluationEntity.Status.FAILED) {
            throw new EvaluationNotRetryableException();
        }
        // The interview feature publishes the finished event again: register() resets the row to PENDING
        // in this transaction and evaluate() runs after commit, exactly as for a new Drill.
        interviews.republishFinished(userId, sessionId);
        return evaluations.findById(sessionId).map(this::view);
    }

    /** The result of the user's Drill, if it is finished. */
    @Transactional(readOnly = true)
    public Optional<EvaluationView> find(UUID userId, UUID sessionId) {
        return evaluations.findById(sessionId)
                .filter(e -> e.getOwnerId().equals(userId.toString()))
                .map(this::view);
    }

    /** All graded Drills of the user, newest first. */
    @Transactional(readOnly = true)
    public List<DrillResult> results(UUID userId) {
        return evaluations.findByOwnerIdAndStatusOrderByCompletedAtDesc(userId.toString(), EvaluationEntity.Status.DONE)
                .stream()
                .flatMap(e -> Optional.ofNullable(view(e).result()).stream()
                        .map(r -> new DrillResult(e.getSessionId(), e.getTechnology(), e.getGoalRole(), r.level(),
                                r.goalLevel(), r.confidence(), e.getCompletedAt())))
                .toList();
    }

    private EvaluationView view(EvaluationEntity e) {
        EvaluationView.Status status = EvaluationView.Status.valueOf(e.getStatus().name());
        if (e.getStatus() != EvaluationEntity.Status.DONE) {
            return new EvaluationView(status, null, e.getError());
        }
        try {
            return new EvaluationView(status, json.readValue(e.getResultJson(), EvaluationResult.class), null);
        } catch (JsonProcessingException ex) {
            return new EvaluationView(EvaluationView.Status.FAILED, null, "The stored result could not be read.");
        }
    }

    private OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }
}
