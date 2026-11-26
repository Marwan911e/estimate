package com.idse.beta.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;

import org.junit.jupiter.api.Test;

/** A burst of model-calling requests from one user is stopped; the daily limits alone allow a script to hammer the AI server. */
class ModelCallLimiterTest {

    private static final class MovableClock extends Clock {
        private Instant now = Instant.parse("2026-11-25T10:00:00Z");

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
    private final ModelCallLimiter limiter = new ModelCallLimiter(clock, 3);
    private final UUID alice = UUID.randomUUID();

    @Test
    void theCallAfterTheLimitInOneMinuteIsRejected() {
        limiter.check(alice);
        limiter.check(alice);
        limiter.check(alice);

        assertThatThrownBy(() -> limiter.check(alice)).isInstanceOf(RateLimitExceededException.class)
                .hasMessageContaining("too fast");
    }

    @Test
    void theWindowSlidesSoAnOldCallStopsCounting() {
        limiter.check(alice);
        clock.advance(Duration.ofSeconds(30));
        limiter.check(alice);
        limiter.check(alice);
        assertThatThrownBy(() -> limiter.check(alice)).isInstanceOf(RateLimitExceededException.class);

        clock.advance(Duration.ofSeconds(31)); // the first call is now more than a minute old
        limiter.check(alice);
        assertThatThrownBy(() -> limiter.check(alice)).isInstanceOf(RateLimitExceededException.class);

        clock.advance(Duration.ofMinutes(2));
        limiter.check(alice);
    }

    @Test
    void usersAreCountedSeparately() {
        for (int i = 0; i < 3; i++) {
            limiter.check(alice);
        }

        limiter.check(UUID.randomUUID()); // someone else is not affected
        assertThat(limiter.limit()).isEqualTo(3);
    }
}
