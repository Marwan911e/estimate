package com.idse.beta.assessment.repository;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;

/** The blueprint: topic, hidden rubric (Agent 2 only) and turn budget. */
@Entity
public class AssessmentTemplate {

    @Id
    @GeneratedValue
    private UUID id;

    @Column(nullable = false, unique = true)
    private String topic;

    @Column(nullable = false, length = 10000)
    private String hiddenRubric;

    private int maxTurns;

    protected AssessmentTemplate() {
    }

    public AssessmentTemplate(String topic, String hiddenRubric, int maxTurns) {
        this.topic = topic;
        this.hiddenRubric = hiddenRubric;
        this.maxTurns = maxTurns;
    }

    public void update(String hiddenRubric, int maxTurns) {
        this.hiddenRubric = hiddenRubric;
        this.maxTurns = maxTurns;
    }

    public UUID getId() { return id; }
    public String getTopic() { return topic; }
    public String getHiddenRubric() { return hiddenRubric; }
    public int getMaxTurns() { return maxTurns; }
}
