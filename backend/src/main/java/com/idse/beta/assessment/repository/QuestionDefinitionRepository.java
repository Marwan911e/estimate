package com.idse.beta.assessment.repository;

import java.util.UUID;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestionDefinitionRepository extends JpaRepository<QuestionDefinition, UUID> {
    List<QuestionDefinition> findByTemplateId(UUID templateId);
}
