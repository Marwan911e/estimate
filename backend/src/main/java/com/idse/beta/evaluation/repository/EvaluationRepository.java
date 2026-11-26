package com.idse.beta.evaluation.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EvaluationRepository extends JpaRepository<EvaluationEntity, UUID> {

    /** Evaluations still PENDING that were requested before the given time (their job is gone or stuck). */
    List<EvaluationEntity> findByStatusAndRequestedAtBefore(EvaluationEntity.Status status, java.time.OffsetDateTime before);

    /** Finished results of a user, newest first (for the Skill Card). */
    List<EvaluationEntity> findByOwnerIdAndStatusOrderByCompletedAtDesc(String ownerId, EvaluationEntity.Status status);
}
