package com.idse.beta.skillcard.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.idse.beta.FakeLlm;
import com.idse.beta.account.service.AccountService;
import com.idse.beta.evaluation.service.EvaluationService;
import com.idse.beta.evaluation.service.EvaluationView;
import com.idse.beta.interview.service.InterviewRules;
import com.idse.beta.interview.service.InterviewService;

/** Share Skill Card: the owner turns a public link on and off; the public page shows levels and nothing private. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FakeLlm.Config.class)
class ShareSkillCardTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    AccountService accounts;
    @Autowired
    InterviewService drills;
    @Autowired
    EvaluationService evaluations;

    private record Owner(UUID id, String name, UserDetails login) {
    }

    private Owner owner() {
        String name = "u" + UUID.randomUUID().toString().substring(0, 8);
        UUID id = accounts.register(name, "Password123!", null).id();
        accounts.setGoal(id, "Backend", "Mid-level");
        return new Owner(id, name, accounts.loadUserByUsername(name));
    }

    private String enable(Owner o) throws Exception {
        String body = mvc.perform(post("/api/skill-card/share").with(user(o.login())).with(csrf()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private void drill(Owner o, String technology) throws InterruptedException {
        var d = drills.start(o.id(), technology, null);
        for (int i = 0; i < InterviewRules.DEFAULT_QUESTIONS; i++) {
            d = drills.answer(o.id(), d.id(), "Answer " + i, false);
        }
        for (int i = 0; i < 100; i++) {
            if (evaluations.find(o.id(), d.id()).orElseThrow().status() != EvaluationView.Status.PENDING) {
                return;
            }
            Thread.sleep(50);
        }
        throw new AssertionError("evaluation still pending");
    }

    @Test
    void theOwnerTurnsSharingOnSeesItTurnsItOffAndGetsANewTokenNextTime() throws Exception {
        Owner o = owner();
        mvc.perform(get("/api/skill-card/share").with(user(o.login()))).andExpect(jsonPath("$.token").isEmpty());

        String first = enable(o);
        assertThat(first).matches("[A-Za-z0-9_-]{22}"); // 128 bits, base64url
        assertThat(enable(o)).isEqualTo(first); // turning it on twice keeps the link
        mvc.perform(get("/api/skill-card/share").with(user(o.login()))).andExpect(jsonPath("$.token").value(first));
        mvc.perform(get("/api/shared/skill-card/" + first)).andExpect(status().isOk());

        mvc.perform(delete("/api/skill-card/share").with(user(o.login())).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/skill-card/share").with(user(o.login()))).andExpect(jsonPath("$.token").isEmpty());
        mvc.perform(get("/api/shared/skill-card/" + first)).andExpect(status().isNotFound());

        String second = enable(o);
        assertThat(second).isNotEqualTo(first);
        mvc.perform(get("/api/shared/skill-card/" + first)).andExpect(status().isNotFound());
        mvc.perform(get("/api/shared/skill-card/" + second)).andExpect(status().isOk());
    }

    @Test
    void ownerEndpointsNeedALoginAndTheUnknownTokenIs404() throws Exception {
        mvc.perform(get("/api/skill-card/share")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/skill-card/share").with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/shared/skill-card/" + "A".repeat(22))).andExpect(status().isNotFound());
        mvc.perform(get("/api/shared/skill-card/" + "A".repeat(200))).andExpect(status().isNotFound());
    }

    @Test
    void thePublicCardShowsLevelsWithoutLoginAndLeaksNothingPrivate() throws Exception {
        Owner o = owner();
        drill(o, "Java");
        String token = enable(o);

        String body = mvc.perform(get("/api/shared/skill-card/" + token)) // no session, no user
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(o.name()))
                .andExpect(jsonPath("$.generatedAt").exists())
                .andExpect(jsonPath("$.profile.summary").exists())
                .andExpect(jsonPath("$.roles[0].role").value("Backend"))
                .andExpect(jsonPath("$.roles[0].skills[0].technology").value("Java"))
                .andExpect(jsonPath("$.roles[0].skills[0].level").value("Junior+"))
                .andExpect(jsonPath("$.roles[0].skills[0].drills").value(1))
                .andExpect(jsonPath("$.roles[0].skills[0].strength").value("Explains the JVM"))
                .andExpect(jsonPath("$.roles[0].skills[0].gap").value("No generics"))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain(o.id().toString());
        var names = json.readTree(body).findValuesAsText("goal");
        assertThat(names).isEmpty();
        for (String privateField : new String[] {"\"goal", "\"id\"", "goalLevel", "lastSessionId", "sessionId", "ownerId", "github",
                "password", "messages", "transcript", "inGoalRole", "status"}) {
            assertThat(body).doesNotContain(privateField);
        }
    }

    @Test
    void theOwnersCardHasAProfile() throws Exception {
        Owner o = owner();
        mvc.perform(get("/api/skill-card").with(user(o.login())))
                .andExpect(jsonPath("$.goal.role").value("Backend"))
                .andExpect(jsonPath("$.profile.archetype").value("Not enough data yet"));
    }

    @Test
    void deletingTheAccountRemovesTheShare() throws Exception {
        Owner o = owner();
        String token = enable(o);
        accounts.deleteAccount(o.id(), "Password123!");
        mvc.perform(get("/api/shared/skill-card/" + token)).andExpect(status().isNotFound());
    }
}
