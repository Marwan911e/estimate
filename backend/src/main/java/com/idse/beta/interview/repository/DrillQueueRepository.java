package com.idse.beta.interview.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface DrillQueueRepository extends JpaRepository<DrillQueueEntity, DrillQueueEntity.Key> {

    List<DrillQueueEntity> findByOwnerIdOrderByPosition(UUID ownerId);

    /** Bulk delete, flushed first so a new queue can reuse the positions in the same transaction. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from DrillQueueEntity q where q.ownerId = :ownerId")
    void deleteByOwnerId(UUID ownerId);
}
