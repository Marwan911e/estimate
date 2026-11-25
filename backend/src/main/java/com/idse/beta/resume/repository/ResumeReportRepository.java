package com.idse.beta.resume.repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ResumeReportRepository extends JpaRepository<ResumeReportEntity, UUID> {

    List<ResumeReportEntity> findByOwnerIdOrderByCreatedAtDesc(String ownerId);

    long countByOwnerIdAndCreatedAtGreaterThanEqual(String ownerId, OffsetDateTime since);

    List<ResumeReportEntity> findByStatusAndSubmittedAtBefore(ResumeReportEntity.Status status, OffsetDateTime before);

    /** Bulk delete for account deletion; the database cascades to claims and questions. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ResumeReportEntity r where r.ownerId = :ownerId")
    void deleteByOwnerId(String ownerId);
}
