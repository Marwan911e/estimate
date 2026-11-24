package de.fh.dortmund.assessment.domain;

import java.util.UUID;

public class AssessmentSession {
    private UUID id;
    private String candidateId;
    private SessionStatus status;
    private int currentTurn;
    private static final int MAX_TURNS = 6;

    public AssessmentSession(String candidateId) {
        this.id = UUID.randomUUID();
        this.candidateId = candidateId;
        this.status = SessionStatus.CREATED;
        this.currentTurn = 0;
    }

    public void incrementTurn() {
        if (isCompleted()) {
            throw new IllegalStateException("Maximum assessment turns reached.");
        }
        this.currentTurn++;
        updateStatus();
    }

    private void updateStatus() {
        if (this.currentTurn >= MAX_TURNS) {
            this.status = SessionStatus.COMPLETED;
        } else if (this.currentTurn >= 1) {
            this.status = SessionStatus.IN_PROGRESS;
        }
    }

    public boolean isCompleted() {
        return this.status == SessionStatus.COMPLETED;
    }

    public int getCurrentTurn() { return currentTurn; }
    public SessionStatus getStatus() { return status; }
    public UUID getId() { return id; }
}
