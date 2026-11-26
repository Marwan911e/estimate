package com.idse.beta.llm;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.ExpectedCount.times;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.io.IOException;
import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.time.Clock;
import java.time.Duration;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import com.idse.beta.llm.LlmClient.LlmRequest;

/** The real HTTP client against a mock server: what the user is told for a slow, an unreachable and a broken AI server. */
class OpenAiCompatibleLlmClientTest {

    private static final String URL = "http://ai.test/v1/chat/completions";
    private static final String OK = "{\"choices\":[{\"message\":{\"content\":\" hello \"}}]}";

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final OpenAiCompatibleLlmClient client = new OpenAiCompatibleLlmClient(
            new LlmProperties("http://ai.test/v1/", "key", "test-model", 55), builder.build(), builder.build(), Clock.systemUTC());

    private static final LlmRequest REQUEST = LlmRequest.text(null, List.of(LlmMessage.user("hi")));

    @Test
    void aGoodReplyIsReturnedTrimmed() {
        server.expect(requestTo(URL)).andRespond(withSuccess(OK, MediaType.APPLICATION_JSON));

        assertThat(client.chat(REQUEST)).isEqualTo("hello");
    }

    @Test
    void aSlowModelIsReportedAsTooSlowNotAsUnreachable() {
        server.expect(requestTo(URL)).andRespond(withException(new SocketTimeoutException("Read timed out")));

        assertThatThrownBy(() -> client.chat(REQUEST)).isInstanceOf(LlmUnavailableException.class)
                .hasMessageContaining("took too long").hasMessageNotContaining("FH network");
    }

    @Test
    void anUnreachableServerIsReportedAsUnreachable() {
        server.expect(requestTo(URL)).andRespond(withException(new ConnectException("Connection refused")));

        assertThatThrownBy(() -> client.chat(REQUEST)).isInstanceOf(LlmUnavailableException.class)
                .hasMessageContaining("could not be reached").hasMessageContaining("FH network");
    }

    @Test
    void aServerErrorIsReportedAsAProblemOfTheAiServer() {
        server.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.BAD_GATEWAY));

        assertThatThrownBy(() -> client.chat(REQUEST)).isInstanceOf(LlmUnavailableException.class)
                .hasMessageContaining("AI model").hasMessageNotContaining("FH network");
    }

    @Test
    void afterThreeFailuresTheFourthCallFailsFastWithoutReachingTheServer() {
        server.expect(times(LlmCircuitBreaker.FAILURES_TO_OPEN), requestTo(URL))
                .andRespond(withException(new IOException("connect timed out")));
        for (int i = 0; i < LlmCircuitBreaker.FAILURES_TO_OPEN; i++) {
            assertThatThrownBy(() -> client.chat(REQUEST)).isInstanceOf(LlmUnavailableException.class);
        }

        // A fourth request to the server would fail the mock with "no further requests expected".
        assertThatThrownBy(() -> client.chat(REQUEST)).isInstanceOf(LlmUnavailableException.class)
                .hasMessageContaining("temporarily unavailable");
        server.verify();
    }

    @Test
    void aRequestTheServerRejectsDoesNotCountAsTheServerBeingDown() {
        server.expect(times(5), requestTo(URL)).andRespond(withStatus(HttpStatus.BAD_REQUEST));
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> client.chat(REQUEST)).isInstanceOf(LlmUnavailableException.class)
                    .hasMessageNotContaining("temporarily unavailable"); // the breaker stayed closed
        }
        server.verify();
    }

    @Test
    void longRepliesGetTwiceTheTimeOfNormalOnes() {
        assertThat(client.timeoutFor(REQUEST)).isEqualTo(Duration.ofSeconds(55));
        assertThat(client.timeoutFor(LlmRequest.json(null, List.of(), 4000))).isEqualTo(Duration.ofSeconds(110));
    }
}
