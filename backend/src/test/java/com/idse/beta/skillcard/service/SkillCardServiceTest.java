package com.idse.beta.skillcard.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.idse.beta.FakeLlm;
import com.idse.beta.account.service.AccountService;
import com.idse.beta.account.service.Goal;
import com.idse.beta.skillcard.service.SkillCardService.RoleCard;
import com.idse.beta.skillcard.service.SkillCardService.Skill;

/** The Skill Card lists every role, not only the Goal role. */
@SpringBootTest
@Import(FakeLlm.Config.class)
class SkillCardServiceTest {

    @Autowired
    SkillCardService skillCards;
    @Autowired
    AccountService accounts;

    @Test
    void theCardHasOneRoleCardPerRoleWithItsFeaturedTechnologies() {
        UUID user = accounts.register("u" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();
        accounts.setGoal(user, "Frontend", "Junior");

        var card = skillCards.card(user);

        assertThat(card.roles()).extracting(RoleCard::role).containsExactlyElementsOf(SkillCardService.CARDS);
        assertThat(card.roles().get(card.roles().size() - 1).skills()).extracting(Skill::technology).contains("Claude Code", "Codex");
        RoleCard frontend = card.roles().get(0);
        assertThat(frontend.skills()).extracting(Skill::technology)
                .containsExactly("JavaScript", "TypeScript", "React", "HTML & CSS");
        assertThat(frontend.skills()).allMatch(s -> s.inGoalRole() && s.status() == SkillCardService.Status.NOT_ASSESSED);
        assertThat(card.roles().get(1).skills()).extracting(Skill::technology).contains("Java", "Spring Boot");
        assertThat(card.roles().get(1).skills()).noneMatch(Skill::inGoalRole);
        // The old fields stay for existing callers.
        assertThat(card.skills()).extracting(Skill::technology).startsWith("JavaScript");
        assertThat(card.suggestion()).isEqualTo("JavaScript");
    }

    @Test
    void noGoalMeansAnEmptyCard() {
        UUID user = accounts.register("u" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();
        assertThat(skillCards.card(user).roles()).isEmpty();
    }
}
