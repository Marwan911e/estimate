package com.idse.beta.account.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import com.idse.beta.FakeLlm;
import com.idse.beta.evaluation.service.EvaluationService;
import com.idse.beta.evaluation.service.EvaluationView;
import com.idse.beta.interview.service.InterviewRules;
import com.idse.beta.interview.service.InterviewService;
import com.idse.beta.interview.service.SessionNotFoundException;

/** Account edge cases of the user journey: password limits, duplicate sign-ups and deleting an account (S17-S19). */
@SpringBootTest
@Import(FakeLlm.Config.class)
class AccountJourneyTest {

    @Autowired
    AccountService accounts;
    @Autowired
    InterviewService drills;
    @Autowired
    EvaluationService evaluations;

    private static String name() {
        return "u" + UUID.randomUUID().toString().substring(0, 8);
    }

    @Test
    void aPasswordNeedsAnUppercaseLetterADigitAndASymbol() {
        for (String weak : new String[] {"password123!", "Password!!", "Password123"}) {
            assertThatThrownBy(() -> accounts.register(name(), weak, null))
                    .isInstanceOf(AccountException.class).hasMessageContaining("uppercase letter, one number and one symbol");
        }
        assertThat(accounts.register(name(), "Password1!", null).id()).isNotNull();
    }

    @Test
    void aPasswordOver72BytesIsRejectedEvenWhenItHasFewCharacters() {
        String fortyTwoByteChars = "ä".repeat(40); // 40 characters, 80 bytes: BCrypt would silently cut it
        assertThatThrownBy(() -> accounts.register(name(), fortyTwoByteChars, null))
                .isInstanceOf(AccountException.class).hasMessageContaining("72");

        String exactly72Bytes = "Ä1!" + "ä".repeat(34); // 72 bytes, meets the character rules
        assertThat(accounts.register(name(), exactly72Bytes, null).id()).isNotNull();
    }

    @Test
    void concurrentDuplicateRegistrationAlwaysEndsInOneAccountAndATakenMessage() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            for (int round = 0; round < 15; round++) {
                String username = name();
                CountDownLatch go = new CountDownLatch(1);
                List<Future<Object>> attempts = new ArrayList<>();
                for (int i = 0; i < 2; i++) {
                    attempts.add(pool.submit(() -> {
                        go.await();
                        try {
                            return accounts.register(username, "Password123!", null);
                        } catch (AccountException e) {
                            return e;
                        }
                    }));
                }
                go.countDown();
                long created = 0;
                for (Future<Object> attempt : attempts) {
                    Object result = attempt.get(10, TimeUnit.SECONDS); // any other exception type fails the test
                    if (result instanceof AccountException e) {
                        assertThat(e.getMessage()).isEqualTo("This username is taken.");
                    } else {
                        created++;
                    }
                }
                assertThat(created).isEqualTo(1);
            }
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void deletingAnAccountNeedsThePasswordAndRemovesAllItsData() throws Exception {
        String username = name();
        UUID user = accounts.register(username, "Password123!", null).id();
        accounts.setGoal(user, "Backend", "Mid-level");
        var drill = drills.start(user, "Java", null);
        for (int i = 0; i < InterviewRules.DEFAULT_QUESTIONS; i++) {
            drill = drills.answer(user, drill.id(), "Answer " + i, false);
        }
        UUID drillId = drill.id();
        awaitEvaluation(user, drillId);

        assertThatThrownBy(() -> accounts.deleteAccount(user, "wrong-password")).isInstanceOf(AccountException.class);
        assertThat(drills.get(user, drillId)).isNotNull(); // nothing was removed

        accounts.deleteAccount(user, "Password123!");

        assertThatThrownBy(() -> accounts.loadUserByUsername(username)).isInstanceOf(UsernameNotFoundException.class);
        assertThatThrownBy(() -> drills.get(user, drillId)).isInstanceOf(SessionNotFoundException.class);
        assertThat(evaluations.find(user, drillId)).isEmpty();
        assertThat(evaluations.results(user)).isEmpty();
        assertThat(drills.current(user)).isEmpty();
        // The name is free again.
        assertThat(accounts.register(username, "Password123!", null).id()).isNotEqualTo(user);
    }

    private void awaitEvaluation(UUID user, UUID drillId) throws InterruptedException {
        for (int i = 0; i < 100; i++) {
            if (evaluations.find(user, drillId).orElseThrow().status() != EvaluationView.Status.PENDING) {
                return;
            }
            Thread.sleep(50);
        }
        throw new AssertionError("evaluation still pending");
    }
}
