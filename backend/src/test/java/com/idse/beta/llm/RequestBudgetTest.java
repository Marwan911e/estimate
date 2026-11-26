package com.idse.beta.llm;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.Test;

/** One HTTP request may wait for the model for a limited total time, so it never outlives the proxy in front of it. */
class RequestBudgetTest {

    private final AtomicLong nanos = new AtomicLong();
    private final RequestBudget budget = new RequestBudget(nanos::get);

    @Test
    void anotherAttemptIsAllowedOnlyWhileItCouldStillFinishInsideTheBudget() {
        assertThat(budget.allowsAnother(Duration.ofSeconds(55))).isTrue();

        nanos.set(Duration.ofSeconds(60).toNanos()); // 60 s used, 60 s left
        assertThat(budget.allowsAnother(Duration.ofSeconds(55))).isTrue();
        assertThat(budget.allowsAnother(Duration.ofSeconds(61))).isFalse();

        nanos.set(Duration.ofSeconds(70).toNanos()); // 50 s left
        assertThat(budget.allowsAnother(Duration.ofSeconds(55))).isFalse();
    }

    @Test
    void theBudgetIsShorterThanWhatTheProxyAndTheBrowserWaitFor() {
        // nginx waits 130 s and the browser 125 s for a model call (frontend/nginx.conf, frontend/src/api/client.js).
        assertThat(RequestBudget.TOTAL).isLessThan(Duration.ofSeconds(125));
    }
}
