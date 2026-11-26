package com.idse.beta.evaluation.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.idse.beta.FakeLlm;
import com.idse.beta.account.service.AccountService;
import com.idse.beta.interview.service.InterviewFinishedEvent;
import com.idse.beta.interview.service.InterviewRules;
import com.idse.beta.interview.service.InterviewService;

/** Results are never lost: stale evaluations fail cleanly (S13) and a failed one can be retried (S14). */
@SpringBootTest
@Import(FakeLlm.Config.class)
class EvaluationRecoveryTest {

    @Autowired
    InterviewService drills;
    @Autowired
    EvaluationService evaluations;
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
    void stalePendingEvaluationsAreMarkedFailed() {
        UUID session = drills.start(user, "Java", null).id();
        // A PENDING row whose background job died with the server (nothing ever completes it).
        evaluations.register(new InterviewFinishedEvent(session, user.toString(), "Java", "Backend", "Mid-level", 1, java.util.List.of()));
        assertThat(evaluations.find(user, session).orElseThrow().status()).isEqualTo(EvaluationView.Status.PENDING);

        assertThat(evaluations.failStale(Duration.ofMinutes(10))).isZero(); // too young
        assertThat(evaluations.find(user, session).orElseThrow().status()).isEqualTo(EvaluationView.Status.PENDING);

        assertThat(evaluations.failStale(Duration.ofSeconds(-1))).isPositive();
        var view = evaluations.find(user, session).orElseThrow();
        assertThat(view.status()).isEqualTo(EvaluationView.Status.FAILED);
        assertThat(view.error()).contains("retry");
    }

    @Test
    void aFailedEvaluationCanBeRetriedByItsOwnerOnly() throws Exception {
        UUID session = finishWithFailedEvaluation();
        UUID stranger = accounts.register("u" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();

        assertThat(evaluations.retry(stranger, session)).isEmpty();
        assertThat(evaluations.find(user, session).orElseThrow().status()).isEqualTo(EvaluationView.Status.FAILED);

        assertThat(evaluations.retry(user, session).orElseThrow().status()).isEqualTo(EvaluationView.Status.PENDING);
        EvaluationView done = await(session);
        assertThat(done.status()).isEqualTo(EvaluationView.Status.DONE);
        assertThat(done.result().technology()).isEqualTo("Java");
    }

    @Test
    void onlyAFailedEvaluationCanBeRetried() throws Exception {
        UUID session = finish();
        await(session); // DONE
        assertThatThrownBy(() -> evaluations.retry(user, session)).isInstanceOf(EvaluationNotRetryableException.class);
    }

    private UUID finishWithFailedEvaluation() throws Exception {
        llm.evaluatorReplies.add("not json");
        llm.evaluatorReplies.add("still not json");
        UUID session = finish();
        assertThat(await(session).status()).isEqualTo(EvaluationView.Status.FAILED);
        return session;
    }

    private UUID finish() {
        UUID id = drills.start(user, "Java", null).id();
        for (int i = 1; i <= InterviewRules.DEFAULT_QUESTIONS; i++) {
            drills.answer(user, id, "Answer " + i, false);
        }
        return id;
    }

    private EvaluationView await(UUID session) throws InterruptedException {
        for (int i = 0; i < 100; i++) {
            EvaluationView v = evaluations.find(user, session).orElseThrow();
            if (v.status() != EvaluationView.Status.PENDING) {
                return v;
            }
            Thread.sleep(50);
        }
        throw new AssertionError("evaluation still pending");
    }
}
