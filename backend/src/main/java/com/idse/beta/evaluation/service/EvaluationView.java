package com.idse.beta.evaluation.service;

/**
 * What the candidate sees of an evaluation.
 *
 * @param status PENDING (still running), DONE or FAILED
 * @param result the verdict when DONE, otherwise null
 * @param error  a short reason when FAILED, otherwise null
 */
public record EvaluationView(Status status, EvaluationResult result, String error) {

    public enum Status {
        PENDING,
        DONE,
        FAILED
    }
}
