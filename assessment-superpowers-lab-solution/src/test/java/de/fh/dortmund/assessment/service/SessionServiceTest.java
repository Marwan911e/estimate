package de.fh.dortmund.assessment.service;

import de.fh.dortmund.assessment.domain.AssessmentSession;
import de.fh.dortmund.assessment.domain.SessionStatus;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class SessionServiceTest {

    private final SessionService sessionService = new SessionService();

    @Test
    void rejectsEmptyUserInput() {
        AssessmentSession session = new AssessmentSession("candidate-1");
        assertThrows(IllegalArgumentException.class,
            () -> sessionService.processNewTurn(session, "   "));
    }

    @Test
    void seventhTurnIsRejectedWithIllegalStateException() {
        AssessmentSession session = new AssessmentSession("candidate-1");
        for (int i = 1; i <= 6; i++) {
            sessionService.processNewTurn(session, "Answer " + i);
        }
        assertEquals(6, session.getCurrentTurn());

        assertThrows(IllegalStateException.class,
            () -> sessionService.processNewTurn(session, "Answer 7"));
        assertEquals(6, session.getCurrentTurn());
    }

    @Test
    void sixthTurnMovesSessionToCompleted() {
        AssessmentSession session = new AssessmentSession("candidate-1");
        for (int i = 1; i <= 5; i++) {
            sessionService.processNewTurn(session, "Answer " + i);
            assertEquals(SessionStatus.IN_PROGRESS, session.getStatus());
        }

        sessionService.processNewTurn(session, "Answer 6");

        assertEquals(6, session.getCurrentTurn());
        assertEquals(SessionStatus.COMPLETED, session.getStatus());
    }

    @Test
    void firstTurnMovesSessionToInProgress() {
        AssessmentSession session = new AssessmentSession("candidate-1");
        sessionService.processNewTurn(session, "My first answer");
        assertEquals(1, session.getCurrentTurn());
        assertEquals(SessionStatus.IN_PROGRESS, session.getStatus());
    }
}
