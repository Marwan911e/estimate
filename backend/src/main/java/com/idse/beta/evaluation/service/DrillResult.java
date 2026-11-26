package com.idse.beta.evaluation.service;

import java.time.OffsetDateTime;
import java.util.UUID;

/** One graded Drill, for the Skill Card. */
public record DrillResult(UUID sessionId, String technology, String level, String goalLevel, String confidence,
        OffsetDateTime completedAt) {
}
