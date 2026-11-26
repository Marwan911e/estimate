package com.idse.beta.interview.service;

/** The interviewer is still answering the previous message of this Drill. */
public class TurnInProgressException extends RuntimeException {

    public TurnInProgressException() {
        super("The interviewer is still answering your previous message. Please wait a moment.");
    }
}
