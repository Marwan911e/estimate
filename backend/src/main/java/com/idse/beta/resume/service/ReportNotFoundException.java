package com.idse.beta.resume.service;

/** No such report, or it belongs to someone else (the same answer, so ids cannot be probed). */
public class ReportNotFoundException extends RuntimeException {

    public ReportNotFoundException() {
        super("Report not found.");
    }
}
