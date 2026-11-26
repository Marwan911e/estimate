package com.idse.beta.resume.service;

/** The CV, the text or the answers break a rule (file type, size, empty, unknown question...). */
public class InvalidResumeException extends RuntimeException {

    public InvalidResumeException(String message) {
        super(message);
    }
}
