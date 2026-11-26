package com.idse.beta.resume.repository;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/** One Resume Report (PDR-004): the confirmed CV text, its claims and, after evaluation, the verdicts. */
@Entity
@Table(name = "resume_report")
public class ResumeReportEntity {

    public enum Status {
        /** Claims and questions exist; the user has not answered yet. */
        AWAITING_ANSWERS,
        /** Answers are in; the evaluator works in the background. */
        EVALUATING,
        DONE,
        FAILED
    }

    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false, length = 64)
    private String ownerId;

    @Column(name = "cv_text", nullable = false, length = 20000)
    private String cvText;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(nullable = false, length = 80)
    private String model;

    @Column(length = 500)
    private String error;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "submitted_at")
    private OffsetDateTime submittedAt;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    @OneToMany(mappedBy = "report", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("seq")
    private List<ResumeClaimEntity> claims = new ArrayList<>();

    protected ResumeReportEntity() {
        // for JPA
    }

    public ResumeReportEntity(UUID id, String ownerId, String cvText, String model, OffsetDateTime createdAt) {
        this.id = id;
        this.ownerId = ownerId;
        this.cvText = cvText;
        this.model = model;
        this.status = Status.AWAITING_ANSWERS;
        this.createdAt = createdAt;
    }

    public void addClaim(ResumeClaimEntity claim) {
        claims.add(claim);
    }

    public void submitted(OffsetDateTime when) {
        this.status = Status.EVALUATING;
        this.submittedAt = when;
        this.error = null;
        this.completedAt = null;
    }

    public void done(OffsetDateTime when) {
        this.status = Status.DONE;
        this.error = null;
        this.completedAt = when;
    }

    public void failed(String message, OffsetDateTime when) {
        this.status = Status.FAILED;
        this.error = message.length() > 500 ? message.substring(0, 500) : message;
        this.completedAt = when;
    }

    public UUID getId() {
        return id;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public String getCvText() {
        return cvText;
    }

    public Status getStatus() {
        return status;
    }

    public String getModel() {
        return model;
    }

    public String getError() {
        return error;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getSubmittedAt() {
        return submittedAt;
    }

    public OffsetDateTime getCompletedAt() {
        return completedAt;
    }

    public List<ResumeClaimEntity> getClaims() {
        return claims;
    }
}
