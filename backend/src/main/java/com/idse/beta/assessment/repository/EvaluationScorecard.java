package com.idse.beta.assessment.repository;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;

/** Agent 2's final result, parsed from JSON. */
@Entity
public class EvaluationScorecard {

    @Id
    @GeneratedValue
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", unique = true)
    private AssessmentSession session;

    private int overallScore;

    @Column(length = 20000)
    private String rawJsonReport;

    protected EvaluationScorecard() {
    }

    public EvaluationScorecard(AssessmentSession session, int overallScore, String rawJsonReport) {
        this.session = session;
        this.overallScore = overallScore;
        this.rawJsonReport = rawJsonReport;
    }

    public UUID getId() { return id; }
    public AssessmentSession getSession() { return session; }
    public int getOverallScore() { return overallScore; }
    public String getRawJsonReport() { return rawJsonReport; }
}
