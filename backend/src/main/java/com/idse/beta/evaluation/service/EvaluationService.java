package com.idse.beta.evaluation.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
    private final Clock clock;

    EvaluationService(EvaluationRepository evaluations, EvaluatorAgent evaluator, ObjectMapper json, Clock clock) {
        this.evaluations = evaluations;
        this.evaluator = evaluator;
        this.json = json;
        this.clock = clock;
    }

    /** Runs inside the interview's transaction: the PENDING row exists as soon as the interview is finished. */
    @EventListener
    public void register(InterviewFinishedEvent interview) {
        evaluations.save(new EvaluationEntity(interview.sessionId(), interview.ownerId(), interview.technology(),
                evaluator.model(), now()));
    }

    /** Runs after the interview is committed, on a background thread. */
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void evaluate(InterviewFinishedEvent interview) {
        EvaluationEntity entity = evaluations.findById(interview.sessionId()).orElseThrow();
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
                        .map(r -> new DrillResult(e.getSessionId(), e.getTechnology(), r.level(), r.goalLevel(),
                                r.confidence(), e.getCompletedAt())))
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
