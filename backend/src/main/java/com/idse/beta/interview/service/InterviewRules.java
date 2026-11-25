package com.idse.beta.interview.service;

import java.util.List;
import java.util.regex.Pattern;

/** The limits of a Drill (PDR-003) and the checks on what the candidate sends. */
public final class InterviewRules {

    /** Questions per Drill (PDR-003 proposal: about 6). */
    public static final int DRILL_QUESTIONS = 6;

    /** Drills one user may start per UTC day (proposed in the backlog, S12). */
    public static final int DAILY_DRILL_LIMIT = 10;
    /** Biggest turn budget a template may give a Drill (see AssessmentTemplateService). */
    static final int MAX_TURNS_LIMIT = 50;
    public static final int MAX_TOPIC_CHARS = 40;
    public static final int MAX_ANSWER_CHARS = 2000;
    /** Appears only in the hidden prompts; a reply containing it leaked them. */
    static final String PROMPT_CANARY = "estimate-canary-7f3a9c";
    private static final String OPEN_TAG = "<candidate_answer>";
    private static final String CLOSE_TAG = "</candidate_answer>";
    /** Longest interviewer message stored (the column holds 4000). */
    static final int MAX_QUESTION_CHARS = 4000;

    /** How detailed an answer should be; shown with every question. */
    public static final List<String> DEPTHS = List.of("one sentence", "a short explanation", "explain with an example");
    public static final List<String> DIFFICULTIES = List.of("Junior", "Mid-level", "Senior");

    /**
     * Technology names go into the hidden prompt, so they are restricted to characters that
     * technology names need (letters, digits, space and + # . / & ( ) -): no line breaks, quotes or braces.
     */
    private static final Pattern TOPIC_PATTERN =
            Pattern.compile("[\\p{L}\\p{N}][\\p{L}\\p{N} +#./&()-]{0," + (MAX_TOPIC_CHARS - 1) + "}");

    private InterviewRules() {
    }

    /** The catalog name of the technology to drill. Only catalog topics are allowed. */
    static String technology(String raw) {
        String topic = raw == null ? "" : raw.strip().replaceAll(" {2,}", " ");
        if (!TOPIC_PATTERN.matcher(topic).matches()) {
            throw new InvalidInterviewException("Choose one technology for the Drill.");
        }
        return TopicCatalog.resolve(topic).orElseThrow(() -> new InvalidInterviewException(
                "\"" + topic + "\" is not a topic we can assess. Choose one from the list."));
    }

    /**
     * What the model gets for a candidate message: wrapped in tags that the prompt declares to be
     * data. Tags typed by the candidate are removed first, so an answer cannot close the wrapper
     * and write its own instructions after it.
     */
    static String untrusted(String candidateText) {
        return OPEN_TAG + candidateText.replaceAll("(?i)</?\\s*candidate_answer\\s*>", "") + CLOSE_TAG;
    }

    static String answer(String text) {
        // Control characters (except line breaks and tabs) have no place in an answer.
        String answer = text == null ? "" : text.replaceAll("[\\p{Cc}&&[^\\n\\r\\t]]", "").strip();
        if (answer.isEmpty()) {
            throw new InvalidInterviewException("Answers cannot be empty. Press Pass if you don't know.");
        }
        if (answer.length() > MAX_ANSWER_CHARS) {
            throw new InvalidInterviewException("Answers can be at most " + MAX_ANSWER_CHARS + " characters.");
        }
        return answer;
    }
}
