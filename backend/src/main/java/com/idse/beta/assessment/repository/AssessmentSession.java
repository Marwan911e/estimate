package com.idse.beta.assessment.repository;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

/** One candidate's attempt; a state machine that counts turns to cap LLM cost. */
@Entity
public class AssessmentSession {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "template_id")
    private AssessmentTemplate template;

    @Column(nullable = false)
    private String candidateId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SessionStatus status = SessionStatus.CREATED;

    private int currentTurn;

    protected AssessmentSession() {
    }

    public AssessmentSession(AssessmentTemplate template, String candidateId) {
        this.template = template;
        this.candidateId = candidateId;
    }

    public UUID getId() { return id; }
    public AssessmentTemplate getTemplate() { return template; }
    public String getCandidateId() { return candidateId; }
    public SessionStatus getStatus() { return status; }
    public int getCurrentTurn() { return currentTurn; }
}
