package com.idse.beta.interview.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.idse.beta.FakeLlm;

/** The HTTP API with login (TDR-003): sessions, CSRF, ownership, and that prompts never leak. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FakeLlm.Config.class)
class SessionControllerTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;

    private MockHttpSession registerWithGoal() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String name = "u" + UUID.randomUUID().toString().substring(0, 8);
        mvc.perform(post("/api/auth/register").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + name + "\",\"password\":\"password123\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value(name));
        mvc.perform(put("/api/account/goal").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"Backend\",\"level\":\"Mid-level\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.goal.level").value("Mid-level"));
        return session;
    }

    @Test
    void withoutLoginTheApiAnswers401() throws Exception {
        mvc.perform(get("/api/sessions/current")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/skill-card")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/topics")).andExpect(status().isOk());
    }

    @Test
    void theGoalCanBeSavedFromTheViteDevServer() throws Exception {
        // Through the Vite proxy the browser's Origin (localhost:5174) differs from the Host.
        MockHttpSession me = registerWithGoal();
        mvc.perform(put("/api/account/goal").session(me).with(csrf()).header("Origin", "http://localhost:5174")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"Frontend\",\"level\":\"Junior\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void postsWithoutTheCsrfTokenAreRejected() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void aLoggedInUserRunsADrillAndOnlyTheyCanSeeIt() throws Exception {
        MockHttpSession me = registerWithGoal();
        String body = mvc.perform(post("/api/sessions").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"technology\":\"Java\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.technology").value("Java"))
                .andExpect(jsonPath("$.messages[0].depth").value("one sentence"))
                .andReturn().getResponse().getContentAsString();
        String id = json.readTree(body).get("id").asText();
        assertThat(body).doesNotContain("interviewer of").doesNotContain("Rubric");

        mvc.perform(post("/api/sessions/" + id + "/turn").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pass\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answered").value(1))
                .andExpect(jsonPath("$.messages[1].passed").value(true));

        MockHttpSession someoneElse = registerWithGoal();
        mvc.perform(get("/api/sessions/" + id).session(someoneElse)).andExpect(status().isNotFound());
        mvc.perform(get("/api/skill-card").session(me))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.goal.role").value("Backend"))
                .andExpect(jsonPath("$.suggestion").value("Java"));
    }

    @Test
    void loginLogoutAndWrongPassword() throws Exception {
        MockHttpSession first = registerWithGoal();
        String name = json.readTree(mvc.perform(get("/api/auth/me").session(first)).andReturn().getResponse()
                .getContentAsString()).get("username").asText();

        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + name + "\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("Wrong username or password."));

        MockHttpSession second = new MockHttpSession();
        mvc.perform(post("/api/auth/login").session(second).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + name + "\",\"password\":\"password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.goal.role").value("Backend"));

        mvc.perform(post("/api/auth/logout").session(first).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").session(first)).andExpect(status().isUnauthorized());
    }

    @Test
    void registrationRulesAndUnknownTopics() throws Exception {
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"ab\",\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"valid.name\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());

        MockHttpSession me = registerWithGoal();
        mvc.perform(post("/api/sessions").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"technology\":\"banana\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("\"banana\" is not a topic we can assess. Choose one from the list."));
    }
}
