package com.idse.beta.account.service;

import java.util.List;

/**
 * The user's Goal (PDR-003): a role and the level they are aiming for. Until there is a level
 * rubric, the Goal level counts for every technology of the role.
 */
public record Goal(String role, String level) {

    public static final List<String> ROLES = List.of("Frontend", "Backend", "DevOps", "Product Manager");
    /** All levels, lowest first. "+" means between two levels, e.g. "Junior+". */
    public static final List<String> LEVELS = List.of("Beginner", "Junior", "Junior+", "Mid-level", "Mid-level+", "Senior");
    /** Levels a Goal can aim for. */
    public static final List<String> GOAL_LEVELS = List.of("Junior", "Mid-level", "Senior");

    /** Position on the scale, or -1 for an unknown level. */
    public static int rank(String level) {
        return level == null ? -1 : LEVELS.indexOf(level);
    }
}
