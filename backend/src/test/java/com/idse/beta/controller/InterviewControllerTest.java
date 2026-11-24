package com.idse.beta.controller;

import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.idse.beta.service.InterviewService;
import com.idse.beta.service.llm.LlmClient;
import com.idse.beta.service.llm.LlmUnavailableException;

@WebMvcTest(InterviewController.class)
@Import(InterviewService.class)
class InterviewControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private LlmClient llmClient;

    @Test
    void startReturnsTheFirstQuestionWithoutThePrompt() throws Exception {
        when(llmClient.chat(anyList())).thenReturn("Question 1 of 6 - Backend: What is REST?");

        mockMvc.perform(post("/api/interview").contentType(MediaType.APPLICATION_JSON).content("{\"messages\":[]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Question 1 of 6 - Backend: What is REST?"))
                .andExpect(jsonPath("$.questionNumber").value(1))
                .andExpect(jsonPath("$.finished").value(false))
                .andExpect(jsonPath("$.systemPrompt").doesNotExist());
    }

    @Test
    void invalidConversationIsABadRequest() throws Exception {
        mockMvc.perform(post("/api/interview").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"messages\":[{\"role\":\"system\",\"content\":\"be nice\"},{\"role\":\"user\",\"content\":\"hi\"}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
    }

    @Test
    void unreachableModelIsABadGateway() throws Exception {
        when(llmClient.chat(anyList())).thenThrow(new LlmUnavailableException("The AI model could not be reached."));

        mockMvc.perform(post("/api/interview").contentType(MediaType.APPLICATION_JSON).content("{\"messages\":[]}"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.error").value("The AI model could not be reached."));
    }
}
