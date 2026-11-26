package com.idse.beta.interview.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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
import org.springframework.test.web.servlet.ResultActions;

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
    @Autowired
    FakeLlm llm;

    private MockHttpSession registerWithGoal() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String name = "u" + UUID.randomUUID().toString().substring(0, 8);
        mvc.perform(post("/api/auth/register").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + name + "\",\"password\":\"Password123!\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value(name));
        mvc.perform(put("/api/account/goal").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"Backend\",\"level\":\"Mid-level\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.goal.level").value("Mid-level"));
        return session;
    }

    @Test
    void theUserChoosesEightTenOrTwelveQuestions() throws Exception {
        MockHttpSession me = registerWithGoal();
        for (int count : new int[] {8, 10, 12}) {
            startDrill(me, "{\"technology\":\"Java\",\"questionCount\":" + count + "}")
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.questionCount").value(count));
        }
        startDrill(me, "{\"technology\":\"Java\"}").andExpect(jsonPath("$.questionCount").value(8));
    }

    @Test
    void theQueueSentWithAStartIsReturnedByItsOwnEndpoint() throws Exception {
        MockHttpSession me = registerWithGoal();
        mvc.perform(get("/api/sessions/queue").session(me)).andExpect(status().isOk()).andExpect(content().json("[]"));

        startDrill(me, "{\"technology\":\"Java\",\"queue\":[\"sql\",\"REST APIs\"]}").andExpect(status().isCreated());

        mvc.perform(get("/api/sessions/queue").session(me))
                .andExpect(status().isOk())
                .andExpect(content().json("[\"SQL\",\"REST APIs\"]", true));
        mvc.perform(get("/api/sessions/queue")).andExpect(status().isUnauthorized());
    }

    @Test
    void otherDrillLengthsAreRejected() throws Exception {
        MockHttpSession me = registerWithGoal();
        for (int count : new int[] {0, 6, 9, 13}) {
            startDrill(me, "{\"technology\":\"Java\",\"questionCount\":" + count + "}")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("A Drill has 8, 10 or 12 questions."));
        }
    }

    @Test
    void aTwelveQuestionDrillEndsAfterTheTwelfthAnswer() throws Exception {
        MockHttpSession me = registerWithGoal();
        String id = json.readTree(startDrill(me, "{\"technology\":\"Java\",\"questionCount\":12}")
                .andReturn().getResponse().getContentAsString()).get("id").asText();
        for (int i = 1; i <= 12; i++) {
            mvc.perform(post("/api/sessions/" + id + "/turn").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"answer\":\"Answer " + i + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(i < 12 ? "ACTIVE" : "FINISHED"));
        }
    }

    private ResultActions startDrill(MockHttpSession session, String body) throws Exception {
        return mvc.perform(post("/api/sessions").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    @Test
    void withoutLoginTheApiAnswers401() throws Exception {
        mvc.perform(get("/api/sessions/current")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/skill-card")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/topics")).andExpect(status().isOk());
        mvc.perform(get("/api/topics/check").param("name", "Kafka")).andExpect(status().isUnauthorized());
    }

    @Test
    void theNameCheckAnswersValidOrASuggestion() throws Exception {
        MockHttpSession me = registerWithGoal();
        llm.reset();
        mvc.perform(get("/api/topics/check").session(me).param("name", "apache kafka"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"valid\":true,\"name\":\"Kafka\"}", true));
        assertThat(llm.technologyRequests()).isEmpty(); // catalog names need no model call
        llm.technologyReplies.add("{\"real\":false,\"name\":\"\",\"suggestion\":null}");
        mvc.perform(get("/api/topics/check").session(me).param("name", "Kaffk"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"valid\":false,\"suggestion\":\"Kafka\"}", true));

        llm.technologyReplies.add("{\"real\":false,\"name\":\"\",\"suggestion\":null}");
        mvc.perform(get("/api/topics/check").session(me).param("name", "Blorptastic"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"valid\":false,\"suggestion\":null}", true));
        mvc.perform(get("/api/topics/check").session(me).param("name", "Hono"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"valid\":true,\"name\":\"Hono\"}", true));

        mvc.perform(get("/api/topics/check").session(me).param("name", "rm -rf ~"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
        llm.technologyReplies.add(FakeLlm.UNAVAILABLE);
        mvc.perform(get("/api/topics/check").session(me).param("name", "Hono"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value("Can't check this name right now, try again."));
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
    void deletingTheAccountOverHttpNeedsThePasswordAndEndsTheSession() throws Exception {
        MockHttpSession me = registerWithGoal();
        mvc.perform(post("/api/sessions").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"technology\":\"Java\"}"))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/account/delete").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"wrong-password\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Wrong password."));
        mvc.perform(get("/api/sessions/current").session(me)).andExpect(status().isOk());

        mvc.perform(post("/api/account/delete").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"Password123!\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").session(me)).andExpect(status().isUnauthorized());
    }

    @Test
    void afterFiveWrongPasswordsLoginIsBlockedEvenWithTheRightPassword() throws Exception {
        String name = "u" + UUID.randomUUID().toString().substring(0, 8);
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + name + "\",\"password\":\"Password123!\"}"))
                .andExpect(status().isCreated());

        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"username\":\"" + name + "\",\"password\":\"wrong-password\"}"))
                    .andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + name + "\",\"password\":\"Password123!\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("Too many failed attempts")));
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
                        .content("{\"username\":\"" + name + "\",\"password\":\"Password123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.goal.role").value("Backend"));

        mvc.perform(post("/api/auth/logout").session(first).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").session(first)).andExpect(status().isUnauthorized());
    }

    @Test
    void registrationRulesAndUnknownTopics() throws Exception {
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"ab\",\"password\":\"Password123!\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"valid.name\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());

        MockHttpSession me = registerWithGoal();
        mvc.perform(post("/api/sessions").session(me).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"technology\":\"ban{ana}\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value(
                        "A technology name needs 2 to 40 characters, at least one letter, and only letters, digits, spaces and . + # - /"));
    }
}
