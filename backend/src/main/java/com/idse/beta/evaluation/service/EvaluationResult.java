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
 * @param sampleAnswers a short model answer per asked question, shown muted under the candidate's answer
 *                   (null for results stored before it existed)
 */
public record EvaluationResult(
        String technology,
        String level,
        String goalLevel,
        String confidence,
        List<Finding> strengths,
        List<Finding> gaps,
        List<LearnItem> learnNext,
        String summary,
        List<SampleAnswer> sampleAnswers) {

    /** A strength or gap, citing the question it comes from. */
    public record Finding(String text, int question) {
    }

    /** What to learn next. {@code source}: "answer" or "pass" (the candidate passed that question). */
    public record LearnItem(String text, int question, String source) {
    }

    /** A short model answer to one question, for the candidate to learn from after the Drill. */
    public record SampleAnswer(int question, String text) {
    }

    EvaluationResult withFacts(String technology, String goalLevel) {
        return new EvaluationResult(technology, level, goalLevel, confidence, strengths, gaps, learnNext, summary, sampleAnswers);
    }
}
