package com.idse.beta.llm;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Stops the app from waiting on an AI server that is down. After {@value #FAILURES_TO_OPEN} failed calls in a
 * row it opens: for {@link #COOLDOWN} every call fails at once with a clear message, instead of each user waiting
 * for the connect or read timeout again (and every waiting request holding a thread). After the cooldown one
 * trial call goes through; if it succeeds the breaker closes, if it fails the cooldown starts again.
 * Only failures of the server or the network count, not requests the server rejected (4xx).
 */
final class LlmCircuitBreaker {

    static final int FAILURES_TO_OPEN = 3;
    static final Duration COOLDOWN = Duration.ofSeconds(30);

    private final Clock clock;
    private int failures;
    /** Set while open or half-open; null when closed. */
    private Instant openUntil;
    private boolean trialInFlight;

    LlmCircuitBreaker(Clock clock) {
        this.clock = clock;
    }

    /** @throws LlmUnavailableException while the breaker is open (or a trial call is still running) */
    synchronized void beforeCall() {
        if (openUntil == null) {
            return;
        }
        if (clock.instant().isBefore(openUntil) || trialInFlight) {
            throw new LlmUnavailableException("The AI model is temporarily unavailable. Please try again in a minute.");
        }
        trialInFlight = true; // the first call after the cooldown tests whether the server is back
    }

    synchronized void success() {
        failures = 0;
        openUntil = null;
        trialInFlight = false;
    }

    synchronized void failure() {
        trialInFlight = false;
        failures++;
        if (failures >= FAILURES_TO_OPEN || openUntil != null) {
            openUntil = clock.instant().plus(COOLDOWN);
        }
    }

    synchronized boolean isOpen() {
        return openUntil != null;
    }
}
