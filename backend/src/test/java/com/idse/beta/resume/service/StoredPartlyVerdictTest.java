package com.idse.beta.resume.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import com.idse.beta.resume.repository.ResumeClaimEntity;
import com.idse.beta.resume.repository.ResumeClaimEntity.Verdict;

/** Reports stored before 2026-11-26 may hold "partly"; the user now sees only confirmed or not confirmed. */
class StoredPartlyVerdictTest {

    @ParameterizedTest(name = "partly, claimed {0}, shown {1}: {2}")
    @CsvSource(nullValues = "-", value = {
            "Junior,    Junior,    HOLDS_UP",
            "Junior,    Mid-level, HOLDS_UP",
            "Mid-level, Junior+,   HOLDS_UP",
            "Mid-level, Junior,    NOT_SHOWN",
            "Senior,    Mid-level, NOT_SHOWN",
            "Junior,    Beginner,  NOT_SHOWN",
            "-,         Junior,    HOLDS_UP" })
    void partlyCountsWhenTheShownLevelIsAtMostOneStepBelowTheClaim(String claimed, String shown, Verdict expected) {
        assertThat(ResumeRules.outcome(claim(claimed, Verdict.PARTLY, shown))).isEqualTo(expected);
    }

    @ParameterizedTest
    @CsvSource({ "HOLDS_UP", "NOT_SHOWN" })
    void theTwoCurrentVerdictsStayAsTheyAre(Verdict verdict) {
        assertThat(ResumeRules.outcome(claim("Senior", verdict, "Junior"))).isEqualTo(verdict);
    }

    private static ResumeClaimEntity claim(String claimed, Verdict verdict, String shown) {
        var claim = new ResumeClaimEntity(null, 1, "Java", "Java services", claimed);
        claim.verdict(verdict, shown, "Feedback.", List.of(1));
        return claim;
    }
}
