package com.idse.beta.evaluation.repository;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** The evaluator's result for one interview session. */
@Entity
@Table(name = "evaluation")
public class EvaluationEntity {

    public enum Status {
        PENDING,
        DONE,
        FAILED
    }

    @Id
    @Column(name = "session_id")
    private UUID sessionId;

    @Column(name = "owner_id", nullable = false, length = 64)
    private String ownerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(nullable = false, length = 80)
    private String model;

    @Column(name = "result_json", length = 20000)
    private String resultJson;

    @Column(length = 500)
    private String error;

    @Column(name = "requested_at", nullable = false)
    private OffsetDateTime requestedAt;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    @Column(length = 40)
    private String technology;

    @Column(name = "goal_role", length = 20)
    private String goalRole;

    protected EvaluationEntity() {
        // for JPA
    }

    public EvaluationEntity(UUID sessionId, String ownerId, String technology, String goalRole, String model,
            OffsetDateTime requestedAt) {
        this.sessionId = sessionId;
        this.ownerId = ownerId;
        this.technology = technology;
        this.goalRole = goalRole;
        this.model = model;
        this.status = Status.PENDING;
        this.requestedAt = requestedAt;
    }

    public void done(String resultJson, OffsetDateTime when) {
        this.status = Status.DONE;
        this.resultJson = resultJson;
        this.completedAt = when;
    }

    public void failed(String error, OffsetDateTime when) {
        this.status = Status.FAILED;
        this.error = error.length() > 500 ? error.substring(0, 500) : error;
        this.completedAt = when;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public String getTechnology() {
        return technology;
    }

    public String getGoalRole() {
        return goalRole;
    }

    public OffsetDateTime getCompletedAt() {
        return completedAt;
    }

    public Status getStatus() {
        return status;
    }

    public String getResultJson() {
        return resultJson;
    }

    public String getError() {
        return error;
    }
}
