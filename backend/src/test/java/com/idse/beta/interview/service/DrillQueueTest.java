package com.idse.beta.interview.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Collections;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.idse.beta.FakeLlm;
import com.idse.beta.account.service.AccountService;

/** The technologies waiting after the current Drill live on the server (E15), so a closed tab does not lose them. */
@SpringBootTest
@Import(FakeLlm.Config.class)
class DrillQueueTest {

    @Autowired
    InterviewService drills;
    @Autowired
    AccountService accounts;
    @Autowired
    FakeLlm llm;

    private UUID user;

    @BeforeEach
    void setUp() {
        llm.reset();
        user = newUser();
    }

    private UUID newUser() {
        UUID id = accounts.register("u" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();
        accounts.setGoal(id, "DevOps", "Junior");
        return id;
    }

    @Test
    void theRestOfANewDrillIsStoredInOrderWithCatalogNames() {
        drills.start(user, "Linux", null, List.of("git", "Docker"));

        assertThat(drills.queue(user)).containsExactly("Git", "Docker");
    }

    @Test
    void startingWithoutAQueueKeepsItAndAnEmptyQueueClearsIt() {
        drills.start(user, "Linux", null, List.of("Git", "Docker"));

        drills.start(user, "Java", null); // e.g. Practise on the Skill Card
        assertThat(drills.queue(user)).containsExactly("Git", "Docker");

        drills.start(user, "Git", null, List.of("Docker"));
        assertThat(drills.queue(user)).containsExactly("Docker");

        drills.start(user, "Docker", null, List.of());
        assertThat(drills.queue(user)).isEmpty();
    }

    @Test
    void duplicatesAndTheStartedTechnologyAreDropped() {
        drills.start(user, "Linux", null, List.of("Git", "git", "Linux", "Docker"));

        assertThat(drills.queue(user)).containsExactly("Git", "Docker");
    }

    @Test
    void anInvalidQueueIsRejectedBeforeAnythingStartsOrIsAsked() {
        drills.start(user, "Linux", null, List.of("Git"));
        int calls = llm.interviewerRequests().size();

        assertThatThrownBy(() -> drills.start(user, "Docker", null, List.of("ban{ana}")))
                .isInstanceOf(InvalidInterviewException.class);
        List<String> tooMany = Collections.nCopies(InterviewRules.MAX_QUEUE + 1, "Git");
        assertThatThrownBy(() -> drills.start(user, "Docker", null, tooMany)).isInstanceOf(InvalidInterviewException.class);

        assertThat(llm.interviewerRequests()).hasSize(calls);
        assertThat(drills.queue(user)).containsExactly("Git");
    }

    @Test
    void eachUserHasTheirOwnQueue() {
        drills.start(user, "Linux", null, List.of("Git"));

        assertThat(drills.queue(newUser())).isEmpty();
    }

    @Test
    void deletingTheAccountDeletesTheQueue() {
        drills.start(user, "Linux", null, List.of("Git"));

        accounts.deleteAccount(user, "Password123!");

        assertThat(drills.queue(user)).isEmpty();
    }
}
