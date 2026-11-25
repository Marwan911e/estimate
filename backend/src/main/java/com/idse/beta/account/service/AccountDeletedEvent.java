package com.idse.beta.account.service;

import java.util.UUID;

/**
 * Published inside the transaction that deletes an account. Features that store personal data of the
 * user (Drills, transcripts, results) listen to it and remove that data, so deletion is complete
 * without the account feature knowing about them.
 */
public record AccountDeletedEvent(UUID userId) {
}
