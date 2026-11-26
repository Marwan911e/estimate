package com.idse.beta.config;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Burst limit for requests that make the server call the AI model (a Drill start, an answer, a Resume
 * Report). The daily limits and turn budgets cap the total; this stops a script from using a whole day's
 * budget in seconds on the shared AI server. A sliding window of one minute per user, kept in memory
 * (a restart resets it). A person never gets near the default of 12 calls per minute.
 * <p>
 * Other features may create their own instance with another limit and key, e.g. the public Skill Card page per IP.
 */
@Component
public class ModelCallLimiter {

    private static final Duration WINDOW = Duration.ofMinutes(1);

    private final Map<Object, Deque<Instant>> calls = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int limit;

    public ModelCallLimiter(Clock clock, @Value("${limits.model-calls-per-minute:12}") int limit) {
        this.clock = clock;
        this.limit = limit;
    }

    int limit() {
        return limit;
    }

    /** Counts one model-calling request of the user.
     *
     * @throws RateLimitExceededException if the user already made {@code limit} such requests in the last minute
     */
    public void check(UUID userId) {
        checkKey(userId);
    }

    /** Counts one request for any key (a user id, an IP address). */
    public void checkKey(Object key) {
        Instant now = clock.instant();
        Deque<Instant> recent = calls.computeIfAbsent(key, id -> new ArrayDeque<>());
        synchronized (recent) {
            while (!recent.isEmpty() && !recent.peekFirst().plus(WINDOW).isAfter(now)) {
                recent.pollFirst();
            }
            if (recent.size() >= limit) {
                throw new RateLimitExceededException();
            }
            recent.addLast(now);
        }
        if (calls.size() > 10_000) {
            calls.values().removeIf(d -> d.isEmpty() || !d.peekLast().plus(WINDOW).isAfter(now));
        }
    }
}
