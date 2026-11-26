package com.idse.beta.account.repository;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** An account (TDR-003) with its Goal (PDR-003). */
@Entity
@Table(name = "app_user")
public class UserEntity {

    @Id
    private UUID id;

    @Column(nullable = false, length = 40)
    private String username;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(length = 40)
    private String github;

    @Column(name = "goal_role", length = 20)
    private String goalRole;

    @Column(name = "goal_level", length = 20)
    private String goalLevel;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    protected UserEntity() {
        // for JPA
    }

    public UserEntity(UUID id, String username, String passwordHash, String github, OffsetDateTime createdAt) {
        this.id = id;
        this.username = username;
        this.passwordHash = passwordHash;
        this.github = github;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getGithub() {
        return github;
    }

    public String getGoalRole() {
        return goalRole;
    }

    public String getGoalLevel() {
        return goalLevel;
    }

    public void setGoal(String role, String level) {
        this.goalRole = role;
        this.goalLevel = level;
    }
}
