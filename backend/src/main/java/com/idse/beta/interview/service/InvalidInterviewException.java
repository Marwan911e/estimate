package com.idse.beta.interview.service;

/** The interview request breaks a rule (topics, question count, conversation shape, limits). */
public class InvalidInterviewException extends RuntimeException {

    public InvalidInterviewException(String message) {
        super(message);
    }
}
