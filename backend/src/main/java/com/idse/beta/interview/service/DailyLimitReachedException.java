package com.idse.beta.interview.service;

/** The user already started the maximum number of Drills today (protects the AI budget). */
public class DailyLimitReachedException extends RuntimeException {

    public DailyLimitReachedException(int limit) {
        super("You reached today's limit of " + limit + " Drills. Try again tomorrow.");
    }
}
