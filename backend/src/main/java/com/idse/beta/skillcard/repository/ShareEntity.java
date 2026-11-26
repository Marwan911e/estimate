package com.idse.beta.skillcard.repository;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** The public link of a user's Skill Card. No row = sharing is off. */
@Entity
@Table(name = "skill_card_share")
public class ShareEntity {

    @Id
    @Column(name = "owner_id")
    private UUID ownerId;

    @Column(nullable = false, length = 43)
    private String token;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    protected ShareEntity() {
        // for JPA
    }

    public ShareEntity(UUID ownerId, String token, OffsetDateTime createdAt) {
        this.ownerId = ownerId;
        this.token = token;
        this.createdAt = createdAt;
    }

    public UUID getOwnerId() {
        return ownerId;
    }

    public String getToken() {
        return token;
    }
}
