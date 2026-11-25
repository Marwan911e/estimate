package com.idse.beta.interview.repository;

import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface InterviewSessionRepository extends JpaRepository<InterviewSessionEntity, UUID> {

    /** Locks the session row, so two answers to the same session are handled one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from InterviewSessionEntity s where s.id = :id")
    Optional<InterviewSessionEntity> findForUpdate(UUID id);

    long countByOwnerIdAndCreatedAtGreaterThanEqual(String ownerId, java.time.OffsetDateTime since);

    java.util.List<InterviewSessionEntity> findByOwnerIdAndStatusInOrderByCreatedAtDesc(
            String ownerId, Collection<InterviewSessionEntity.Status> statuses);

    /** Bulk delete; the database cascades to transcript_entry and evaluation. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from InterviewSessionEntity s where s.ownerId = :ownerId")
    void deleteByOwnerId(String ownerId);

    Optional<InterviewSessionEntity> findFirstByOwnerIdAndStatusInOrderByCreatedAtDesc(
            String ownerId, Collection<InterviewSessionEntity.Status> statuses);
}
