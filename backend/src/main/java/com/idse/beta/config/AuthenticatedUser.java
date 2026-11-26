package com.idse.beta.config;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * The logged-in user, as stored in the session. Shared by all features: controllers get it with
 * {@code @AuthenticationPrincipal} and pass {@link #id()} to their services. No roles yet (TDR-003).
 */
public class AuthenticatedUser implements UserDetails {

    private final UUID id;
    private final String username;
    private final transient String passwordHash;

    public AuthenticatedUser(UUID id, String username, String passwordHash) {
        this.id = id;
        this.username = username;
        this.passwordHash = passwordHash;
    }

    public UUID id() {
        return id;
    }

    /** The owner id stored on sessions and evaluations. */
    public String ownerId() {
        return id.toString();
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of();
    }
}
