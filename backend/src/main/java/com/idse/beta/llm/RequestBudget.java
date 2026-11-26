package com.idse.beta.llm;

import java.time.Duration;
import java.util.function.LongSupplier;

/**
 * The total time one HTTP request to this backend may spend waiting for the AI model. A request that calls the
 * model twice (a retry after an invalid reply) could otherwise take two full timeouts and outlive the browser
 * (125 s) and the nginx proxy (130 s), which would answer with a gateway error while the server keeps working.
 * Agents ask {@link #allowsAnother} before a retry: a retry that could not finish inside the budget is skipped.
 */
public final class RequestBudget {

    /** Shorter than the browser and nginx waits (frontend/src/api/client.js, frontend/nginx.conf). */
    public static final Duration TOTAL = Duration.ofSeconds(120);

    private final LongSupplier nanos;
    private final long start;

    RequestBudget(LongSupplier nanos) {
        this.nanos = nanos;
        this.start = nanos.getAsLong();
    }

    /** A budget that starts now. */
    public static RequestBudget start() {
        return new RequestBudget(System::nanoTime);
    }

    /** True if a call that may take up to {@code attempt} could still finish inside the total budget. */
    public boolean allowsAnother(Duration attempt) {
        return (nanos.getAsLong() - start) + attempt.toNanos() <= TOTAL.toNanos();
    }
}
