package com.idse.beta.skillcard.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.idse.beta.skillcard.service.SkillCardService.RoleCard;
import com.idse.beta.skillcard.service.SkillCardService.Skill;
import com.idse.beta.skillcard.service.SkillCardService.Source;
import com.idse.beta.skillcard.service.SkillCardService.Status;

/** The profile rules, computed from levels only. */
class ProfileSummaryTest {

    /** "Java=Mid-level", or just "Docker" for not assessed. */
    private static RoleCard role(String role, String... skills) {
        return new RoleCard(role, Arrays.stream(skills).map(s -> {
            String[] p = s.split("=");
            String level = p.length > 1 ? p[1] : null;
            return new Skill(p[0], false, level, "Mid-level", level == null ? null : "medium", level == null ? 0 : 1, null, null,
                    level == null ? Status.NOT_ASSESSED : Status.BELOW_GOAL, level == null ? Source.NONE : Source.DRILL);
        }).toList());
    }

    @Test
    void fewerThanTwoAssessedTechnologiesIsNotEnoughData() {
        ProfileSummary p = ProfileSummary.of(List.of(role("Backend", "Java=Senior", "Docker")));
        assertThat(p.role()).isNull();
        assertThat(p.archetype()).isEqualTo("Not enough data yet");
        assertThat(p.strongest()).isEmpty();
        assertThat(ProfileSummary.of(List.of()).archetype()).isEqualTo("Not enough data yet");
    }

    @Test
    void aiToolsAreNeverTheSuggestedRole() {
        ProfileSummary onlyAi = ProfileSummary.of(List.of(role("Backend", "Java"), role("AI tools", "Claude Code=Senior", "Codex=Mid-level")));
        assertThat(onlyAi.role()).isNull();
        assertThat(onlyAi.strongest()).containsExactly("Claude Code", "Codex");

        ProfileSummary mixed = ProfileSummary.of(List.of(role("Backend", "Java=Junior"), role("AI tools", "Claude Code=Senior")));
        assertThat(mixed.role()).isEqualTo("Backend");
    }

    @Test
    void theRoleWithTheHighestAverageLevelWinsAndTheSentenceExplainsIt() {
        ProfileSummary p = ProfileSummary.of(List.of(
                role("Frontend", "React=Junior", "CSS=Junior+"),
                role("Backend", "Java=Mid-level", "Spring Boot=Mid-level", "SQL=Junior", "Docker", "CI/CD"),
                role("DevOps"),
                role("Product Manager")));

        assertThat(p.role()).isEqualTo("Backend");
        assertThat(p.archetype()).isEqualTo("Backend developer");
        assertThat(p.strongest()).containsExactly("Java", "Spring Boot", "CSS");
        assertThat(p.canHelpWith()).containsExactly("Java", "Spring Boot");
        assertThat(p.prepareNext()).containsExactly("SQL", "Docker", "CI/CD"); // lowest assessed first, then not assessed
        assertThat(p.summary()).isEqualTo("Strongest in backend work (Java, Spring Boot at Mid-level); prepare SQL and Docker next.");
    }

    @Test
    void aTieInAverageGoesToTheRoleWithMoreAssessedTechnologies() {
        ProfileSummary p = ProfileSummary.of(List.of(
                role("Frontend", "React=Junior"),
                role("Product Manager", "Scrum=Junior", "Roadmaps=Junior", "Discovery")));
        assertThat(p.archetype()).isEqualTo("Product manager");
        assertThat(p.canHelpWith()).isEmpty();
        assertThat(p.prepareNext()).containsExactly("Discovery");
        assertThat(p.summary()).isEqualTo("Strongest in product work (Roadmaps, Scrum at Junior); prepare Discovery next.");
    }

    @Test
    void differentLevelsAreNamedOneByOneAndNothingToPrepareEndsTheSentence() {
        ProfileSummary p = ProfileSummary.of(List.of(role("DevOps", "Docker=Senior", "Kubernetes=Mid-level+")));
        assertThat(p.archetype()).isEqualTo("DevOps engineer");
        assertThat(p.prepareNext()).isEmpty();
        assertThat(p.summary()).isEqualTo("Strongest in DevOps work (Docker at Senior, Kubernetes at Mid-level+).");
    }
}
