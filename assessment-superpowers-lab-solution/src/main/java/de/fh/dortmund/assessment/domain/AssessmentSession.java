package de.fh.dortmund.assessment.domain;

import java.util.UUID;

public class AssessmentSession {
    private static final int MAX_TURNS = 6;

    private final UUID id;
    private final String candidateId;
    private SessionStatus status;
    private int currentTurn;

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
        currentTurn++;
        status = isFinalTurn() ? SessionStatus.COMPLETED : SessionStatus.IN_PROGRESS;
    }

    public boolean isCompleted() {
        return status == SessionStatus.COMPLETED;
    }

    private boolean isFinalTurn() {
        return currentTurn == MAX_TURNS;
    }

    public int getCurrentTurn() { return currentTurn; }
    public SessionStatus getStatus() { return status; }
    public UUID getId() { return id; }
}
