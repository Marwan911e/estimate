package com.idse.beta.interview.service;

import static com.idse.beta.FakeLlm.interviewer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.idse.beta.FakeLlm;
import com.idse.beta.account.service.AccountService;
import com.idse.beta.interview.repository.InterviewSessionEntity;

/**
 * S15: the model call runs outside any database transaction. While the interviewer thinks, no row is
 * locked and no connection is held, a second turn of the same Drill is rejected, and a failed or
 * abandoned call leaves the Drill usable.
 */
@SpringBootTest
@Import(FakeLlm.Config.class)
class TurnConcurrencyTest {

    @Autowired
    InterviewService drills;
    @Autowired
    AccountService accounts;
    @Autowired
    FakeLlm llm;

    private final ExecutorService pool = Executors.newSingleThreadExecutor();
    private UUID user;

    @BeforeEach
    void setUp() {
        llm.reset();
        user = accounts.register("u" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();
        accounts.setGoal(user, "Backend", "Mid-level");
    }

    @AfterEach
    void tearDown() {
        pool.shutdownNow();
    }

    @Test
    void aSecondTurnWhileTheModelAnswersIsRejected() throws Exception {
        SessionView s = drills.start(user, "Java", null);
        var gate = llm.blockNextInterviewerCall();
        Future<SessionView> first = pool.submit(() -> drills.answer(user, s.id(), "first", false));
        assertThat(gate.entered.await(5, TimeUnit.SECONDS)).isTrue();

        assertThatThrownBy(() -> drills.answer(user, s.id(), "second", false)).isInstanceOf(TurnInProgressException.class);
        assertThatThrownBy(() -> drills.back(user, s.id())).isInstanceOf(TurnInProgressException.class);
        assertThat(drills.get(user, s.id()).answered()).isZero(); // reading is not blocked, nothing half-written

        gate.release.countDown();
        assertThat(first.get(5, TimeUnit.SECONDS).answered()).isEqualTo(1);
        assertThat(drills.answer(user, s.id(), "third", false).answered()).isEqualTo(2); // the turn was released
    }

    @Test
    void aFailedModelCallReleasesTheTurnAndStoresNothing() {
        SessionView s = drills.start(user, "Java", null);
        llm.interviewerReplies.add(interviewer("ASK", ""));
        llm.interviewerReplies.add(interviewer("ASK", ""));
        UUID id = s.id();

        assertThatThrownBy(() -> drills.answer(user, id, "first", false)).isInstanceOf(InterviewUnavailableException.class);

        assertThat(drills.get(user, id).answered()).isZero();
        assertThat(drills.answer(user, id, "first again", false).answered()).isEqualTo(1);
    }

    @Test
    void leavingTheDrillWhileTheModelAnswersDiscardsTheLateAnswer() throws Exception {
        SessionView s = drills.start(user, "Java", null);
        var gate = llm.blockNextInterviewerCall();
        Future<SessionView> late = pool.submit(() -> drills.answer(user, s.id(), "too late", false));
        assertThat(gate.entered.await(5, TimeUnit.SECONDS)).isTrue();

        drills.close(user, s.id());
        gate.release.countDown();

        assertThatThrownBy(() -> late.get(5, TimeUnit.SECONDS)).isInstanceOf(ExecutionException.class)
                .hasCauseInstanceOf(InvalidInterviewException.class);
        assertThat(drills.get(user, s.id()).answered()).isZero();
        assertThat(drills.current(user)).isEmpty();
    }

    @Test
    void aFailedStartLeavesNoDrillAndDoesNotCountForTheDailyLimit() {
        llm.interviewerReplies.add(interviewer("ASK", ""));
        llm.interviewerReplies.add(interviewer("ASK", ""));

        assertThatThrownBy(() -> drills.start(user, "Java", null)).isInstanceOf(InterviewUnavailableException.class);

        assertThat(drills.current(user)).isEmpty();
        for (int i = 0; i < InterviewRules.DAILY_DRILL_LIMIT; i++) {
            drills.start(user, "Java", null);
        }
        assertThatThrownBy(() -> drills.start(user, "Java", null)).isInstanceOf(DailyLimitReachedException.class);
    }

    @Test
    void aFailedStartKeepsThePreviousDrillOpen() {
        SessionView previous = drills.start(user, "Java", null);
        llm.interviewerReplies.add(interviewer("ASK", ""));
        llm.interviewerReplies.add(interviewer("ASK", ""));

        assertThatThrownBy(() -> drills.start(user, "SQL", null)).isInstanceOf(InterviewUnavailableException.class);

        assertThat(drills.current(user).orElseThrow().id()).isEqualTo(previous.id());
        assertThat(drills.answer(user, previous.id(), "still here", false).answered()).isEqualTo(1);
    }

    @Test
    void aTurnThatNeverCompletesStopsBlockingAfterTheTimeout() {
        var session = new InterviewSessionEntity(UUID.randomUUID(), user.toString(), "Java", 8, 14, "Backend", "Mid-level",
                OffsetDateTime.now());
        OffsetDateTime started = OffsetDateTime.now();
        session.beginTurn(UUID.randomUUID(), started);
        Duration timeout = InterviewRules.TURN_TIMEOUT;

        assertThat(session.turnInFlight(started.plus(timeout).minusSeconds(1), timeout)).isTrue();
        assertThat(session.turnInFlight(started.plus(timeout).plusSeconds(1), timeout)).isFalse();
    }
}
