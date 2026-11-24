package com.idse.beta.assessment.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AssessmentSessionRepository extends JpaRepository<AssessmentSession, UUID> {
}
