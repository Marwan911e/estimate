package com.idse.beta.account.service;

/** Invalid registration or Goal input. The message is safe to show to the user. */
public class AccountException extends RuntimeException {

    public AccountException(String message) {
        super(message);
    }
}
