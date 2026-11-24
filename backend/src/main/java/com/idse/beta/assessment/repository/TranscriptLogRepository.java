package com.idse.beta.assessment.repository;

import java.util.UUID;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TranscriptLogRepository extends JpaRepository<TranscriptLog, Long> {
    /** Insertion order, because the id is an auto-increment. */
    List<TranscriptLog> findBySessionIdOrderByIdAsc(UUID sessionId);
}
