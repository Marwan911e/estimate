package com.idse.beta.resume.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.idse.beta.resume.service.ClaimData.AnsweredClaim;
import com.idse.beta.resume.service.ClaimData.AnsweredQuestion;
import com.idse.beta.resume.service.ClaimData.ClaimVerdict;

/** A verdict the answers do not support never reaches the user (PDR-004: every verdict cites an answer). */
class VerdictValidatorTest {

    private static AnsweredClaim claim(int number, String... answers) {
        var questions = new ArrayList<AnsweredQuestion>();
        for (int i = 0; i < answers.length; i++) {
            questions.add(new AnsweredQuestion(i + 1, "Q" + (i + 1), answers[i]));
        }
        return new AnsweredClaim(number, "Docker", "Docker pipelines", "Mid-level", questions);
    }

    private static ClaimVerdict verdict(int claim, String verdict, String level, Integer... cites) {
        return new ClaimVerdict(claim, verdict, level, "Fine.", List.of(cites));
    }

    @Test
    void aCorrectSetOfVerdictsHasNoProblems() {
        var claims = List.of(claim(1, "a", "b"), claim(2, "", ""));
        var verdicts = List.of(verdict(1, "HOLDS_UP", "Mid-level", 1, 2), verdict(2, "NOT_SHOWN", "Beginner"));

        assertThat(VerdictValidator.problems(verdicts, claims)).isEmpty();
    }

    @Test
    void everyClaimNeedsExactlyOneVerdict() {
        var claims = List.of(claim(1, "a", "b"), claim(2, "a", "b"));

        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Junior", 1)), claims))
                .anyMatch(p -> p.contains("claim 2"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Junior", 1), verdict(1, "NOT_SHOWN", "Junior"),
                verdict(2, "HOLDS_UP", "Junior", 1)), claims)).anyMatch(p -> p.contains("more than once"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Junior", 1), verdict(2, "HOLDS_UP", "Junior", 1),
                verdict(3, "HOLDS_UP", "Junior", 1)), claims)).anyMatch(p -> p.contains("unknown claim 3"));
    }

    @Test
    void holdsUpMustCiteAnAnsweredQuestion() {
        var claims = List.of(claim(1, "answer", ""));

        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Mid-level")), claims))
                .anyMatch(p -> p.contains("cite"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Junior", 2)), claims))
                .anyMatch(p -> p.contains("skipped"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Junior", 7)), claims))
                .anyMatch(p -> p.contains("question 7"));
    }

    @Test
    void aClaimWithOnlySkippedAnswersCannotHoldUp() {
        var claims = List.of(claim(1, "", " "));

        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Senior", 1)), claims))
                .anyMatch(p -> p.contains("NOT_SHOWN"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "NOT_SHOWN", "Beginner")), claims)).isEmpty();
    }

    @Test
    void levelsAndVerdictsComeFromTheAllowedLists() {
        var claims = List.of(claim(1, "a", "b"));

        assertThat(VerdictValidator.problems(List.of(verdict(1, "MAYBE", "Junior", 1)), claims))
                .anyMatch(p -> p.contains("verdict"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Guru", 1)), claims))
                .anyMatch(p -> p.contains("assessedLevel"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "NOT_SHOWN", "Senior")), claims))
                .anyMatch(p -> p.contains("at most Junior"));
        assertThat(VerdictValidator.problems(List.of(verdict(1, "HOLDS_UP", "Beginner", 1)), claims))
                .anyMatch(p -> p.contains("Beginner"));
    }

    @Test
    void thereIsNoMiddleVerdict() {
        var claims = List.of(claim(1, "a", "b"));

        assertThat(VerdictValidator.problems(List.of(verdict(1, "PARTLY", "Junior", 1)), claims))
                .anyMatch(p -> p.contains("verdict must be one of [HOLDS_UP, NOT_SHOWN]"));
    }

    @Test
    void feedbackThatQuotesTheHiddenPromptIsAProblem() {
        var claims = List.of(claim(1, "a", "b"));
        var leaking = new ClaimVerdict(1, "HOLDS_UP", "Junior", "marker " + ResumeRules.PROMPT_CANARY, List.of(1));
        var quoting = new ClaimVerdict(1, "HOLDS_UP", "Junior", "You are the resume evaluator of estimate", List.of(1));

        assertThat(VerdictValidator.problems(List.of(leaking), claims)).anyMatch(p -> p.contains("hidden instructions"));
        assertThat(VerdictValidator.problems(List.of(quoting), claims)).anyMatch(p -> p.contains("hidden instructions"));
    }
}
