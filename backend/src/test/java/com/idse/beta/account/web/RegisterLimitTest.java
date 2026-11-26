package com.idse.beta.account.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Sign-up is limited per client address (SECURITY finding 8): the username check reveals which names exist,
 * so a script must not be able to try names without limit.
 */
@SpringBootTest(properties = "limits.registrations-per-minute=20")
@AutoConfigureMockMvc
class RegisterLimitTest {

    @Autowired
    MockMvc mvc;

    @Test
    void registrationsFromOneAddressAreLimited() throws Exception {
        int limited = 0;
        for (int i = 0; i < 40; i++) {
            String name = "r" + UUID.randomUUID().toString().substring(0, 8);
            int status = mvc.perform(post("/api/auth/register").with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"username\":\"" + name + "\",\"password\":\"Password123!\"}"))
                    .andReturn().getResponse().getStatus();
            if (status == 429) {
                limited++;
            }
        }
        assertThat(limited).as("sign-ups beyond the limit get 429").isPositive();
    }
}
