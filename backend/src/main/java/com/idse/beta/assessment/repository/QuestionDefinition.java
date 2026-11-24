package com.idse.beta.assessment.repository;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

/** A starting scenario belonging to one template. */
@Entity
public class QuestionDefinition {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "template_id")
    private AssessmentTemplate template;

    @Column(nullable = false, length = 4000)
    private String baseScenario;

    protected QuestionDefinition() {
    }

    public QuestionDefinition(AssessmentTemplate template, String baseScenario) {
        this.template = template;
        this.baseScenario = baseScenario;
    }

    public UUID getId() { return id; }
    public AssessmentTemplate getTemplate() { return template; }
    public String getBaseScenario() { return baseScenario; }
}
