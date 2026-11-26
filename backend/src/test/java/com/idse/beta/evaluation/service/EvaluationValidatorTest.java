package com.idse.beta.evaluation.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.idse.beta.evaluation.service.EvaluationResult.Finding;
import com.idse.beta.evaluation.service.EvaluationResult.LearnItem;
import com.idse.beta.interview.service.InterviewFinishedEvent;
import com.idse.beta.interview.service.InterviewFinishedEvent.AnsweredQuestion;

class EvaluationValidatorTest {

    private static InterviewFinishedEvent drill(boolean... passed) {
        var answers = new ArrayList<AnsweredQuestion>();
        for (int i = 0; i < passed.length; i++) {
            answers.add(new AnsweredQuestion(i + 1, "Q" + (i + 1), "one sentence", "Junior", passed[i] ? "(passed)" : "A", passed[i], null));
        }
        return new InterviewFinishedEvent(UUID.randomUUID(), "owner", "Java", "Backend", "Mid-level", passed.length, answers);
    }

    private static EvaluationResult result(String level, String confidence, List<Finding> strengths, List<LearnItem> learn) {
        return new EvaluationResult(null, level, null, confidence, strengths, List.of(new Finding("gap", 2)), learn, "Summary.", null);
    }

    private static final List<LearnItem> TWO_FROM_ANSWERS = List.of(new LearnItem("Generics", 1, "answer"), new LearnItem("Streams", 2, "answer"));

    @Test
    void aCorrectResultHasNoProblems() {
        var r = result("Junior+", "medium", List.of(new Finding("JVM", 1)), TWO_FROM_ANSWERS);
        assertThat(EvaluationValidator.problems(r, drill(false, false, false))).isEmpty();
    }

    @Test
    void passesLowerTheLevelNotOnlyTheConfidence() {
        // 2 of 8 passed (a quarter): at most Mid-level. 4 of 8 (half): at most Junior.
        boolean[] quarter = {true, true, false, false, false, false, false, false};
        boolean[] half = {true, true, true, true, false, false, false, false};
        var senior = result("Senior", "low", List.of(new Finding("JVM", 5)), List.of(new LearnItem("a", 1, "pass"), new LearnItem("b", 2, "pass")));
        var midPlus = result("Mid-level+", "low", List.of(new Finding("JVM", 5)), List.of(new LearnItem("a", 1, "pass"), new LearnItem("b", 2, "pass")));
        var mid = result("Mid-level", "medium", List.of(new Finding("JVM", 5)), List.of(new LearnItem("a", 1, "pass"), new LearnItem("b", 2, "pass")));
        var junior = result("Junior", "low", List.of(new Finding("JVM", 5)), List.of(new LearnItem("a", 1, "pass"), new LearnItem("b", 2, "pass")));

        assertThat(EvaluationValidator.problems(midPlus, drill(quarter))).anyMatch(p -> p.contains("at most Mid-level"));
        assertThat(EvaluationValidator.problems(senior, drill(quarter))).anyMatch(p -> p.contains("at most Mid-level"));
        assertThat(EvaluationValidator.problems(mid, drill(quarter))).noneMatch(p -> p.contains("at most"));
        assertThat(EvaluationValidator.problems(mid, drill(half))).anyMatch(p -> p.contains("at most Junior"));
        assertThat(EvaluationValidator.problems(junior, drill(half))).noneMatch(p -> p.contains("at most"));
    }

    @Test
    void aResultThatQuotesTheHiddenPromptIsAProblem() {
        var leaking = new EvaluationResult(null, "Junior+", null, "medium", List.of(new Finding("JVM", 1)),
                List.of(new Finding("gap", 2)), TWO_FROM_ANSWERS, "Rubric marker " + EvaluationValidator.PROMPT_CANARY, null);
        var quoting = new EvaluationResult(null, "Junior+", null, "medium", List.of(new Finding("You are the evaluator of \"estimate\"", 1)),
                List.of(new Finding("gap", 2)), TWO_FROM_ANSWERS, "Fine.", null);

        assertThat(EvaluationValidator.problems(leaking, drill(false, false))).anyMatch(p -> p.contains("hidden instructions"));
        assertThat(EvaluationValidator.problems(quoting, drill(false, false))).anyMatch(p -> p.contains("hidden instructions"));
    }

    @Test
    void unknownLevelAndConfidenceAreProblems() {
        var r = result("Guru", "sure", List.of(), TWO_FROM_ANSWERS);
        assertThat(EvaluationValidator.problems(r, drill(false, false)))
                .anyMatch(p -> p.startsWith("level"))
                .anyMatch(p -> p.startsWith("confidence"));
    }

    @Test
    void learnNextNeedsTwoOrThreeItemsCitingTheRightSource() {
        var oneItem = result("Junior", "low", List.of(), List.of(new LearnItem("x", 1, "answer")));
        var wrongSource = result("Junior", "low", List.of(), List.of(new LearnItem("x", 1, "answer"), new LearnItem("y", 2, "answer")));

        assertThat(EvaluationValidator.problems(oneItem, drill(false, false))).anyMatch(p -> p.contains("2 or 3"));
        assertThat(EvaluationValidator.problems(wrongSource, drill(false, true))).anyMatch(p -> p.contains("source \"pass\""));
    }

    @Test
    void aPassLowersConfidenceAndIsNeverAStrength() {
        var high = result("Junior", "high", List.of(new Finding("x", 2)),
                List.of(new LearnItem("x", 1, "answer"), new LearnItem("y", 2, "pass")));
        assertThat(EvaluationValidator.problems(high, drill(false, true, false, false)))
                .anyMatch(p -> p.contains("cannot be high"))
                .anyMatch(p -> p.contains("passed question 2"));
    }

    @Test
    void halfPassedMeansLowConfidenceAndAllPassedMeansBeginner() {
        var r = result("Junior", "medium", List.of(), List.of(new LearnItem("x", 1, "pass"), new LearnItem("y", 2, "pass")));
        assertThat(EvaluationValidator.problems(r, drill(true, true)))
                .anyMatch(p -> p.contains("confidence must be low"))
                .anyMatch(p -> p.contains("must be Beginner"));
    }

    @Test
    void findingsMustCiteARealQuestion() {
        var r = result("Junior", "medium", List.of(new Finding("made up", 9)), TWO_FROM_ANSWERS);
        assertThat(EvaluationValidator.problems(r, drill(false, false))).anyMatch(p -> p.contains("asked question number"));
    }
}
