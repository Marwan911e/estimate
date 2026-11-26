package com.idse.beta.account.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * Brute-force protection of the login (E9): {@value #MAX_FAILURES} wrong passwords for the same
 * username from the same address block further attempts for {@link #WINDOW}. Kept in memory: a restart
 * resets it, and behind a reverse proxy the address is the proxy's, so in Docker it works per username.
 */
@Component
public class LoginThrottle {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);
    private static final int CLEANUP_ABOVE = 10_000;

    /** Failures counted since {@code since}. */
    private record Failures(int count, Instant since) {
    }

    private final Map<String, Failures> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    LoginThrottle(Clock clock) {
        this.clock = clock;
    }

    /** The key is "username|address". */
    public boolean isBlocked(String key) {
        Failures f = failures.get(key);
        return f != null && f.count() >= MAX_FAILURES && !expired(f);
    }

    public void failed(String key) {
        if (failures.size() > CLEANUP_ABOVE) {
            failures.values().removeIf(this::expired);
        }
        failures.merge(key, new Failures(1, clock.instant()),
                (old, fresh) -> expired(old) ? fresh : new Failures(old.count() + 1, old.since()));
    }

    public void succeeded(String key) {
        failures.remove(key);
    }

    private boolean expired(Failures f) {
        return !f.since().plus(WINDOW).isAfter(clock.instant());
    }
}
