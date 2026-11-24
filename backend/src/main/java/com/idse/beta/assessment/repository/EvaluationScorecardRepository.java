package com.idse.beta.assessment.repository;

import java.util.UUID;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EvaluationScorecardRepository extends JpaRepository<EvaluationScorecard, UUID> {
    Optional<EvaluationScorecard> findBySessionId(UUID sessionId);
}
