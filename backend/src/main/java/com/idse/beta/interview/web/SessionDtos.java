package com.idse.beta.interview.web;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.idse.beta.interview.service.SessionView;

/** JSON records of the /api/sessions (Drill) endpoints. */
final class SessionDtos {

    private SessionDtos() {
    }

    /**
     * POST /api/sessions: start a Drill on one technology. {@code questionCount} is optional; {@code queue}, when
     * sent, replaces the technologies waiting after this Drill (an empty list clears them, null keeps them).
     */
    record StartRequest(String technology, Integer questionCount, List<String> queue) {
    }

    /** POST /api/sessions/{id}/turn. {@code pass}: the candidate pressed Pass. */
    record TurnRequest(String answer, boolean pass) {
    }

    /** A Drill as the candidate may see it. */
    record SessionResponse(
            UUID id,
            String technology,
            String goalRole,
            String goalLevel,
            int questionCount,
            String status,
            int questionNumber,
            int answered,
            List<Message> messages,
            String draft,
            OffsetDateTime startedAt) {

        static SessionResponse from(SessionView v) {
            return new SessionResponse(v.id(), v.technology(), v.goalRole(), v.goalLevel(), v.questionCount(),
                    v.status().name(), v.questionNumber(), v.answered(), v.messages().stream().map(Message::from).toList(),
                    v.draft(), v.startedAt());
        }
    }

    /**
     * Role is "assistant" (interviewer) or "user". Depth and difficulty are set on questions; options only
     * on choice questions (null for written ones); note only on a repeated question, if the interviewer gave one;
     * forced on an answer that counted only because no retries were left.
     */
    record Message(String role, int questionNumber, String content, String depth, String difficulty, boolean counted,
            boolean passed, List<String> options, String note, boolean forced) {

        static Message from(SessionView.ShownMessage m) {
            return new Message(m.role() == SessionView.Role.INTERVIEWER ? "assistant" : "user", m.questionNumber(),
                    m.content(), m.depth(), m.difficulty(), m.counted(), m.passed(), m.options(), m.note(), m.forced());
        }
    }
}
