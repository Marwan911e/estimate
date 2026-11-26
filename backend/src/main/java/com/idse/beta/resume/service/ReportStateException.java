package com.idse.beta.resume.service;

/** The report is not in the state this action needs (for example answers were already sent). */
public class ReportStateException extends RuntimeException {

    public ReportStateException(String message) {
        super(message);
    }
}
