package com.idse.beta.evaluation.service;

/** Only a FAILED evaluation can be retried. */
public class EvaluationNotRetryableException extends RuntimeException {

    public EvaluationNotRetryableException() {
        super("Only a failed evaluation can be retried.");
    }
}
