package com.idse.beta.config;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Giant request bodies are refused before parsing, so they cannot be used to abuse the server or the model. */
@SpringBootTest
@AutoConfigureMockMvc
class RequestSizeLimitFilterTest {

    @Autowired
    MockMvc mvc;

    @Test
    void aBodyOverTheLimitGets413() throws Exception {
        String huge = "{\"username\":\"" + "a".repeat(RequestSizeLimitFilter.MAX_BODY_BYTES) + "\",\"password\":\"password123\"}";

        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(huge))
                .andExpect(status().isPayloadTooLarge());
    }

    @Test
    void aNormalBodyPassesTheFilter() throws Exception {
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"sizeok" + System.nanoTime() % 100000 + "\",\"password\":\"password123\"}"))
                .andExpect(status().isCreated());
    }
}
