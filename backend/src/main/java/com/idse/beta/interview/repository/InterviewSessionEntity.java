package com.idse.beta.interview.repository;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One interview. Belongs to the anonymous client that started it. */
@Entity
@Table(name = "interview_session")
public class InterviewSessionEntity {

    public enum Status {
        /** Questions are being asked. */
        ACTIVE,
        /** All questions answered; the evaluation runs or is done. */
        FINISHED,
        /** Left by the candidate (back to topics, or a new interview). Not restored on reload. */
        CLOSED
    }

    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false, length = 64)
    private String ownerId;

    @Column(nullable = false, length = 400)
    private String topics;

    @Column(name = "question_count", nullable = false)
    private int questionCount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "ended_at")
    private OffsetDateTime endedAt;

    /** Turn budget copied from the assessment template: questions plus spare turns. */
    @Column(name = "max_turns", nullable = false)
    private int maxTurns;

    @Column(name = "goal_role", length = 20)
    private String goalRole;

    @Column(name = "goal_level", length = 20)
    private String goalLevel;

    protected InterviewSessionEntity() {
        // for JPA
    }

    /** A Drill on one technology, measured against the Goal the user had when it started. */
    public InterviewSessionEntity(UUID id, String ownerId, String technology, int questionCount, int maxTurns,
            String goalRole, String goalLevel, OffsetDateTime createdAt) {
        this.id = id;
        this.ownerId = ownerId;
        this.topics = technology;
        this.questionCount = questionCount;
        this.maxTurns = maxTurns;
        this.goalRole = goalRole;
        this.goalLevel = goalLevel;
        this.status = Status.ACTIVE;
        this.createdAt = createdAt;
    }

    public String getTechnology() {
        return topics;
    }

    public String getGoalRole() {
        return goalRole;
    }

    public String getGoalLevel() {
        return goalLevel;
    }

    public UUID getId() {
        return id;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public int getQuestionCount() {
        return questionCount;
    }

    public int getMaxTurns() {
        return maxTurns;
    }

    public Status getStatus() {
        return status;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void finish(OffsetDateTime when) {
        this.status = Status.FINISHED;
        this.endedAt = when;
    }

    public void close(OffsetDateTime when) {
        this.status = Status.CLOSED;
        if (endedAt == null) {
            this.endedAt = when;
        }
    }
}
