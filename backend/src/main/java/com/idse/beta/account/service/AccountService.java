package com.idse.beta.account.service;

import java.time.Clock;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.idse.beta.account.repository.UserEntity;
import com.idse.beta.account.repository.UserRepository;
import com.idse.beta.config.AuthenticatedUser;

/** Public contract of the account feature: registration, login lookup and the Goal. */
@Service
public class AccountService implements UserDetailsService {

    private static final Pattern USERNAME = Pattern.compile("[a-z0-9._-]{3,40}");
    private static final Pattern GITHUB = Pattern.compile("[A-Za-z0-9-]{1,39}");
    static final int MIN_PASSWORD = 8;
    static final int MAX_PASSWORD = 72; // BCrypt only uses the first 72 bytes

    /** What the user may see of their account. {@code goal} is null until set. */
    public record AccountView(UUID id, String username, String github, Goal goal) {
    }

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    AccountService(UserRepository users, PasswordEncoder passwords, ApplicationEventPublisher events, Clock clock) {
        this.users = users;
        this.passwords = passwords;
        this.events = events;
        this.clock = clock;
    }

    @Transactional
    public AccountView register(String rawUsername, String password, String rawGithub) {
        String username = rawUsername == null ? "" : rawUsername.strip().toLowerCase(Locale.ROOT);
        if (!USERNAME.matcher(username).matches()) {
            throw new AccountException("Usernames have 3 to 40 characters: letters, digits, . _ -");
        }
        // BCrypt only reads the first 72 BYTES, so the limit is on bytes (an umlaut or emoji counts more than one).
        if (password == null || password.length() < MIN_PASSWORD || password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD) {
            throw new AccountException("Passwords have " + MIN_PASSWORD + " to " + MAX_PASSWORD
                    + " characters (at most " + MAX_PASSWORD + " bytes: special characters count more).");
        }
        // Team decision 2026-11-26: an uppercase letter, a digit and a symbol (the sign-up form shows the same rules).
        if (password.chars().noneMatch(Character::isUpperCase) || password.chars().noneMatch(Character::isDigit)
                || password.chars().allMatch(Character::isLetterOrDigit)) {
            throw new AccountException("Use at least one uppercase letter, one number and one symbol in your password.");
        }
        String github = rawGithub == null || rawGithub.isBlank() ? null : rawGithub.strip();
        if (github != null && !GITHUB.matcher(github).matches()) {
            throw new AccountException("That is not a valid GitHub username.");
        }
        if (users.existsByUsername(username)) {
            throw new AccountException("This username is taken.");
        }
        try {
            // Flush now: two sign-ups with the same name at once pass the check above, the database stops the second.
            UserEntity user = users.saveAndFlush(new UserEntity(UUID.randomUUID(), username, passwords.encode(password), github,
                    OffsetDateTime.now(clock)));
            return view(user);
        } catch (DataIntegrityViolationException e) {
            throw new AccountException("This username is taken.");
        }
    }

    /**
     * Deletes the account and, through {@link AccountDeletedEvent}, all data other features keep for it
     * (TDR-002). The password is required, so a stolen session cannot erase an account.
     */
    @Transactional
    public void deleteAccount(UUID userId, String password) {
        UserEntity user = users.findById(userId).orElseThrow(() -> new AccountException("Account not found."));
        if (password == null || !passwords.matches(password, user.getPasswordHash())) {
            throw new AccountException("Wrong password.");
        }
        events.publishEvent(new AccountDeletedEvent(userId));
        users.delete(user);
    }

    /** Used by Spring Security at login. */
    @Override
    @Transactional(readOnly = true)
    public AuthenticatedUser loadUserByUsername(String username) {
        String key = username == null ? "" : username.strip().toLowerCase(Locale.ROOT);
        return users.findByUsername(key)
                .map(u -> new AuthenticatedUser(u.getId(), u.getUsername(), u.getPasswordHash()))
                .orElseThrow(() -> new UsernameNotFoundException("unknown user"));
    }

    @Transactional(readOnly = true)
    public AccountView account(UUID userId) {
        return view(users.findById(userId).orElseThrow(() -> new AccountException("Account not found.")));
    }

    /** The user's Goal, if set. Used by other features to measure Drills against it. */
    @Transactional(readOnly = true)
    public Optional<Goal> goal(UUID userId) {
        return Optional.ofNullable(account(userId).goal());
    }

    @Transactional
    public AccountView setGoal(UUID userId, String role, String level) {
        if (role == null || !Goal.ROLES.contains(role)) {
            throw new AccountException("Choose a role: " + String.join(", ", Goal.ROLES) + ".");
        }
        if (level == null || !Goal.GOAL_LEVELS.contains(level)) {
            throw new AccountException("Choose a level: " + String.join(", ", Goal.GOAL_LEVELS) + ".");
        }
        UserEntity user = users.findById(userId).orElseThrow(() -> new AccountException("Account not found."));
        user.setGoal(role, level);
        return view(user);
    }

    private static AccountView view(UserEntity u) {
        Goal goal = u.getGoalRole() == null ? null : new Goal(u.getGoalRole(), u.getGoalLevel());
        return new AccountView(u.getId(), u.getUsername(), u.getGithub(), goal);
    }
}
