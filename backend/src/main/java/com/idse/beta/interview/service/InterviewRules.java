package com.idse.beta.interview.service;

import java.util.List;
import java.util.regex.Pattern;

/** The limits of a Drill (PDR-003) and the checks on what the candidate sends. */
public final class InterviewRules {

    /** The Drill lengths the user can choose from (PDR-003). */
    public static final List<Integer> QUESTION_COUNTS = List.of(8, 10, 12);
    public static final int DEFAULT_QUESTIONS = 8;
    /**
     * Extra turns per Drill, shared by repeated questions and "Previous question". Both cost a model
     * call without moving the Drill forward, so they are capped together.
     */
    static final int SPARE_TURNS = 6;
    public static final int MAX_TOPIC_CHARS = 40;
    public static final int MAX_ANSWER_CHARS = 2000;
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

    /** The chosen Drill length; the default when none is given. */
    static int questionCount(Integer chosen) {
        if (chosen == null) {
            return DEFAULT_QUESTIONS;
        }
        if (!QUESTION_COUNTS.contains(chosen)) {
            throw new InvalidInterviewException("A Drill has 8, 10 or 12 questions.");
        }
        return chosen;
    }

    static String answer(String text) {
        String answer = text == null ? "" : text.strip();
        if (answer.isEmpty()) {
            throw new InvalidInterviewException("Answers cannot be empty. Press Pass if you don't know.");
        }
        if (answer.length() > MAX_ANSWER_CHARS) {
            throw new InvalidInterviewException("Answers can be at most " + MAX_ANSWER_CHARS + " characters.");
        }
        return answer;
    }
}
