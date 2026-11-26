package com.idse.beta.evaluation.service;

import java.time.OffsetDateTime;
import java.util.UUID;

/** One graded Drill, for the Skill Card. {@code goalRole}: the role the Drill was taken under (null for old Drills). */
public record DrillResult(UUID sessionId, String technology, String goalRole, String level, String goalLevel, String confidence,
        OffsetDateTime completedAt) {
}
