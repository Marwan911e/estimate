package com.idse.beta.interview.service;

/** The interviewer (the AI model behind it) cannot answer right now. */
public class InterviewUnavailableException extends RuntimeException {

    public InterviewUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
