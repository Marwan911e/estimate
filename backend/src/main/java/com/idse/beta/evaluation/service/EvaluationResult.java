package com.idse.beta.evaluation.service;

import java.util.List;

/**
 * The result of a Drill (PDR-003), exactly as stored and returned to the UI (JSON).
 *
 * @param technology the technology of the Drill
 * @param level      the level shown, e.g. "Junior+"
 * @param goalLevel  the level the Goal needs for this technology (set by the server, not the model)
 * @param confidence low, medium or high: a short Drill gives limited evidence, and Passes lower it
 * @param learnNext  2 to 3 items, each citing the answer or Pass it comes from
 * @param summary    one or two sentences for the candidate
 */
public record EvaluationResult(
        String technology,
        String level,
        String goalLevel,
        String confidence,
        List<Finding> strengths,
        List<Finding> gaps,
        List<LearnItem> learnNext,
        String summary) {

    /** A strength or gap, citing the question it comes from. */
    public record Finding(String text, int question) {
    }

    /** What to learn next. {@code source}: "answer" or "pass" (the candidate passed that question). */
    public record LearnItem(String text, int question, String source) {
    }

    EvaluationResult withFacts(String technology, String goalLevel) {
        return new EvaluationResult(technology, level, goalLevel, confidence, strengths, gaps, learnNext, summary);
    }
}
