package com.idse.beta.interview.service;

/** The session does not exist, or belongs to someone else (both look the same, on purpose). */
public class SessionNotFoundException extends RuntimeException {

    public SessionNotFoundException() {
        super("Interview not found.");
    }
}
