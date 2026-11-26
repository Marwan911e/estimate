package com.idse.beta.config;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import static org.assertj.core.api.Assertions.assertThat;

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
        String huge = "{\"username\":\"" + "a".repeat(RequestSizeLimitFilter.MAX_BODY_BYTES) + "\",\"password\":\"Password123!\"}";

        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(huge))
                .andExpect(status().isPayloadTooLarge());
    }

    @Test
    void theCvEndpointsAllowBiggerBodiesButNotUnlimitedOnes() {
        assertThat(RequestSizeLimitFilter.limitFor("/api/sessions/x/turn")).isEqualTo(RequestSizeLimitFilter.MAX_BODY_BYTES);
        assertThat(RequestSizeLimitFilter.limitFor("/api/resume/reports")).isEqualTo(RequestSizeLimitFilter.MAX_RESUME_BODY_BYTES);
        assertThat(RequestSizeLimitFilter.limitFor("/api/resume/extract")).isEqualTo(RequestSizeLimitFilter.MAX_UPLOAD_BYTES);
        assertThat(RequestSizeLimitFilter.MAX_UPLOAD_BYTES).isGreaterThan(2 * 1024 * 1024); // the 2 MB file fits
    }

    @Test
    void aNormalBodyPassesTheFilter() throws Exception {
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"sizeok" + System.nanoTime() % 100000 + "\",\"password\":\"Password123!\"}"))
                .andExpect(status().isCreated());
    }
}
