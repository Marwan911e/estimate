package com.idse.beta.account.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

/** Brute-force protection of the login: a few wrong passwords, then a pause (E9). */
class LoginThrottleTest {

    /** A clock the test can move. */
    private static final class MovableClock extends Clock {
        private Instant now = Instant.parse("2026-11-25T10:00:00Z");

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final MovableClock clock = new MovableClock();
    private final LoginThrottle throttle = new LoginThrottle(clock);

    @Test
    void afterTooManyWrongPasswordsLoginIsBlockedUntilTheWindowEnds() {
        for (int i = 0; i < LoginThrottle.MAX_FAILURES; i++) {
            assertThat(throttle.isBlocked("alice|1.2.3.4")).isFalse();
            throttle.failed("alice|1.2.3.4");
        }
        assertThat(throttle.isBlocked("alice|1.2.3.4")).isTrue();

        clock.advance(LoginThrottle.WINDOW.minusSeconds(1));
        assertThat(throttle.isBlocked("alice|1.2.3.4")).isTrue();
        clock.advance(Duration.ofSeconds(2));
        assertThat(throttle.isBlocked("alice|1.2.3.4")).isFalse();
    }

    @Test
    void aSuccessfulLoginClearsTheCount() {
        for (int i = 0; i < LoginThrottle.MAX_FAILURES - 1; i++) {
            throttle.failed("bob|1.2.3.4");
        }
        throttle.succeeded("bob|1.2.3.4");
        throttle.failed("bob|1.2.3.4");

        assertThat(throttle.isBlocked("bob|1.2.3.4")).isFalse();
    }

    @Test
    void otherUsersAndOtherAddressesAreNotAffected() {
        for (int i = 0; i < LoginThrottle.MAX_FAILURES; i++) {
            throttle.failed("carol|1.2.3.4");
        }

        assertThat(throttle.isBlocked("carol|1.2.3.4")).isTrue();
        assertThat(throttle.isBlocked("carol|9.9.9.9")).isFalse();
        assertThat(throttle.isBlocked("dave|1.2.3.4")).isFalse();
    }

    @Test
    void oldFailuresDoNotAddUpAcrossWindows() {
        for (int i = 0; i < LoginThrottle.MAX_FAILURES - 1; i++) {
            throttle.failed("erin|1.2.3.4");
        }
        clock.advance(LoginThrottle.WINDOW.plusSeconds(1));
        throttle.failed("erin|1.2.3.4");

        assertThat(throttle.isBlocked("erin|1.2.3.4")).isFalse();
    }
}
