package com.idse.beta.interview.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.idse.beta.FakeLlm;
import com.idse.beta.account.service.AccountService;
import com.idse.beta.config.RateLimitExceededException;
import com.idse.beta.resume.service.ResumeService;

/** The burst limit (3 model-calling requests per minute here) stops a script before the model is called. */
@SpringBootTest(properties = "limits.model-calls-per-minute=3")
@Import(FakeLlm.Config.class)
class BurstLimitTest {

    private static final String CV = "Backend developer with 5 years of experience. Built CI pipelines with Docker and GitLab CI, "
            + "wrote the Jest unit testing setup for a React frontend, and ran PostgreSQL in production.";

    @Autowired
    InterviewService drills;
    @Autowired
    ResumeService resumes;
    @Autowired
    AccountService accounts;
    @Autowired
    FakeLlm llm;

    private UUID user;

    @BeforeEach
    void setUp() {
        llm.reset();
        user = accounts.register("u" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();
        accounts.setGoal(user, "Backend", "Mid-level");
    }

    @Test
    void aBurstOfAnswersIsStoppedBeforeTheModelIsCalled() {
        var drill = drills.start(user, "Java", null); // 1
        drills.answer(user, drill.id(), "one", false); // 2
        drills.answer(user, drill.id(), "two", false); // 3
        int calls = llm.interviewerRequests().size();

        assertThatThrownBy(() -> drills.answer(user, drill.id(), "three", false)).isInstanceOf(RateLimitExceededException.class);

        assertThat(llm.interviewerRequests()).hasSize(calls);
        assertThat(drills.get(user, drill.id()).answered()).isEqualTo(2); // nothing was stored, the Drill is fine
    }

    @Test
    void theLimitIsSharedByDrillsAndResumeReportsOfTheSameUser() {
        drills.start(user, "Java", null);
        drills.start(user, "SQL", null);
        resumes.createReport(user, CV);
        int calls = llm.resumeRequests().size();

        assertThatThrownBy(() -> resumes.createReport(user, CV)).isInstanceOf(RateLimitExceededException.class);

        assertThat(llm.resumeRequests()).hasSize(calls);
    }

    @Test
    void otherUsersAreNotAffected() {
        for (int i = 0; i < 3; i++) {
            drills.start(user, "Java", null);
        }
        UUID other = accounts.register("u" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();
        accounts.setGoal(other, "Backend", "Junior");

        assertThat(drills.start(other, "Java", null).status()).isEqualTo(SessionView.Status.ACTIVE);
    }
}
