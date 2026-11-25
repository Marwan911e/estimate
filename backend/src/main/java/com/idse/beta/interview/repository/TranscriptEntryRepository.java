package com.idse.beta.interview.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

/** Append-only: use {@code save} for new entries only. */
public interface TranscriptEntryRepository extends JpaRepository<TranscriptEntryEntity, Long> {

    List<TranscriptEntryEntity> findBySessionIdOrderBySeq(UUID sessionId);

    boolean existsBySessionId(UUID sessionId);
}
