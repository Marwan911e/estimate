package com.idse.beta.config;

/** The user sends requests that call the AI model faster than a person would (see {@link ModelCallLimiter}). */
public class RateLimitExceededException extends RuntimeException {

    public RateLimitExceededException() {
        super("You are going too fast. Please wait a few seconds and try again.");
    }
}
