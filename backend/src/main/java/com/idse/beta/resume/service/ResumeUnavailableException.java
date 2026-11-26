package com.idse.beta.resume.service;

/** The AI model could not be reached or gave an unusable reply. */
public class ResumeUnavailableException extends RuntimeException {

    public ResumeUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }

    public ResumeUnavailableException(String message) {
        super(message);
    }
}
