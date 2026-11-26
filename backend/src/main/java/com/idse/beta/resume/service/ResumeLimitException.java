package com.idse.beta.resume.service;

/** The user already created the maximum number of Resume Reports today (protects the AI budget). */
public class ResumeLimitException extends RuntimeException {

    public ResumeLimitException() {
        super("You reached today's limit of " + ResumeRules.DAILY_REPORT_LIMIT + " Resume Reports. Try again tomorrow.");
    }
}
