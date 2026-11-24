package de.fh.dortmund.assessment.service;

import de.fh.dortmund.assessment.domain.AssessmentSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SessionService {

    private static final Logger log = LoggerFactory.getLogger(SessionService.class);

    @Transactional
    public void processNewTurn(AssessmentSession session, String userInput) {
        if (userInput == null || userInput.trim().isEmpty()) {
            throw new IllegalArgumentException("User input cannot be empty.");
        }

        session.incrementTurn();
        // Log identifiers only; candidate answers may contain personal data.
        log.info("Processed turn {} for session {}", session.getCurrentTurn(), session.getId());
    }
}
