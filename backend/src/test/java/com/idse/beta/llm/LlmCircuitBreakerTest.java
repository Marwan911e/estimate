package com.idse.beta.llm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

/** When the AI server is down, the app stops waiting on it for a while instead of making every user wait for the timeout. */
class LlmCircuitBreakerTest {

    private static final class MovableClock extends Clock {
        private Instant now = Instant.parse("2026-11-26T10:00:00Z");

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final MovableClock clock = new MovableClock();
    private final LlmCircuitBreaker breaker = new LlmCircuitBreaker(clock);

    private void failTimes(int n) {
        for (int i = 0; i < n; i++) {
            breaker.beforeCall();
            breaker.failure();
        }
    }

    @Test
    void afterThreeFailuresInARowCallsFailFastWithoutWaiting() {
        failTimes(LlmCircuitBreaker.FAILURES_TO_OPEN);

        assertThatThrownBy(breaker::beforeCall).isInstanceOf(LlmUnavailableException.class).hasMessageContaining("temporarily unavailable");
    }

    @Test
    void aSuccessInBetweenResetsTheCount() {
        failTimes(LlmCircuitBreaker.FAILURES_TO_OPEN - 1);
        breaker.beforeCall();
        breaker.success();
        failTimes(LlmCircuitBreaker.FAILURES_TO_OPEN - 1);

        breaker.beforeCall(); // still closed
    }

    @Test
    void afterTheCooldownExactlyOneTrialCallIsLetThroughAndASuccessClosesTheBreaker() {
        failTimes(LlmCircuitBreaker.FAILURES_TO_OPEN);
        clock.advance(LlmCircuitBreaker.COOLDOWN.plusSeconds(1));

        breaker.beforeCall(); // the trial
        assertThatThrownBy(breaker::beforeCall).isInstanceOf(LlmUnavailableException.class); // others wait for its result
        breaker.success();

        breaker.beforeCall();
        breaker.beforeCall();
    }

    @Test
    void aFailedTrialOpensTheBreakerForAnotherCooldown() {
        failTimes(LlmCircuitBreaker.FAILURES_TO_OPEN);
        clock.advance(LlmCircuitBreaker.COOLDOWN.plusSeconds(1));
        breaker.beforeCall();
        breaker.failure();

        assertThatThrownBy(breaker::beforeCall).isInstanceOf(LlmUnavailableException.class);
        clock.advance(LlmCircuitBreaker.COOLDOWN.plusSeconds(1));
        breaker.beforeCall(); // a new trial is allowed
        assertThat(breaker.isOpen()).isTrue();
    }
}
