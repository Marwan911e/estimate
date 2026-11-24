package com.idse.beta.evaluation.web;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import com.idse.beta.config.AuthenticatedUser;
import com.idse.beta.evaluation.service.EvaluationResult;
import com.idse.beta.evaluation.service.EvaluationService;

/** HTTP entry point of the evaluation feature. The UI polls it until the status is not PENDING. */
@RestController
public class EvaluationController {

    /** status: PENDING, DONE or FAILED. */
    public record EvaluationResponse(String status, EvaluationResult result, String error) {
    }

    private final EvaluationService evaluations;

    public EvaluationController(EvaluationService evaluations) {
        this.evaluations = evaluations;
    }

    /** 404 until the Drill is finished (or when it is not this user's). */
    @GetMapping("/api/sessions/{id}/evaluation")
    public ResponseEntity<EvaluationResponse> get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return evaluations.find(user.id(), id)
                .map(v -> ResponseEntity.ok(new EvaluationResponse(v.status().name(), v.result(), v.error())))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
