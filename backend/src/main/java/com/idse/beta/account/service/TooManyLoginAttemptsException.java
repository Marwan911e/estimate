package com.idse.beta.account.service;

/** Too many wrong passwords for this username from this address; try again later. */
public class TooManyLoginAttemptsException extends RuntimeException {

    public TooManyLoginAttemptsException() {
        super("Too many failed attempts. Please wait 15 minutes and try again.");
    }
}
