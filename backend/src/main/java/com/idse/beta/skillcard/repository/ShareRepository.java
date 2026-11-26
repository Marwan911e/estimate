package com.idse.beta.skillcard.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ShareRepository extends JpaRepository<ShareEntity, UUID> {

    Optional<ShareEntity> findByToken(String token);
}
