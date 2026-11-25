package com.idse.beta;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import com.idse.beta.llm.LlmClient;

/**
 * Fake model for tests: plays both agents and records every request. Tests never call the real AI.
 * Interviewer: ASKs "Question N of the drill" (or DONE at the end), unless a reply is queued.
 * Evaluator: returns the queued JSON, else a valid Junior+ result.
 */
public class FakeLlm implements LlmClient {

    public static final String VALID_RESULT = """
            {"level":"Junior+","confidence":"medium",
             "strengths":[{"text":"Explains the JVM","question":1}],
             "gaps":[{"text":"No generics","question":2}],
             "learnNext":[{"text":"Generics","question":2,"source":"answer"},
                          {"text":"Streams","question":3,"source":"answer"}],
             "summary":"A solid start."}""";

    private static final Pattern ASK = Pattern.compile("(?i)ask question (\\d+) of");

    public final List<LlmRequest> requests = new ArrayList<>();
    public final Deque<String> interviewerReplies = new ArrayDeque<>();
    public final Deque<String> evaluatorReplies = new ArrayDeque<>();

    public synchronized void reset() {
        requests.clear();
        interviewerReplies.clear();
        evaluatorReplies.clear();
    }

    /** A JSON reply of the interviewer agent. */
    public static String interviewer(String action, String question) {
        return "{\"action\":\"" + action + "\",\"question\":\"" + question
                + "\",\"depth\":\"one sentence\",\"difficulty\":\"Junior\"}";
    }

    @Override
    public String chat(LlmRequest request) {
        Gate held = gate;
        if (held != null && !request.messages().get(0).content().contains("You are the evaluator")) {
            gate = null;
            held.entered.countDown();
            try {
                held.release.await(10, java.util.concurrent.TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        return respond(request);
    }

    /** Holds the next interviewer call until {@link Gate#release} is counted down (to test concurrent turns). */
    public static final class Gate {
        public final java.util.concurrent.CountDownLatch entered = new java.util.concurrent.CountDownLatch(1);
        public final java.util.concurrent.CountDownLatch release = new java.util.concurrent.CountDownLatch(1);
    }

    private volatile Gate gate;

    public Gate blockNextInterviewerCall() {
        gate = new Gate();
        return gate;
    }

    private synchronized String respond(LlmRequest request) {
        requests.add(request);
        String system = request.messages().get(0).content();
        if (system.contains("You are the evaluator")) {
            return evaluatorReplies.isEmpty() ? VALID_RESULT : evaluatorReplies.poll();
        }
        if (!interviewerReplies.isEmpty()) {
            return interviewerReplies.poll();
        }
        if (system.contains("the Drill is over: use action DONE")) {
            return interviewer("DONE", "");
        }
        Matcher m = ASK.matcher(system);
        return interviewer("ASK", "Question " + (m.find() ? m.group(1) : "?") + " of the drill");
    }

    public synchronized List<LlmRequest> evaluatorRequests() {
        return requests.stream().filter(r -> r.messages().get(0).content().contains("You are the evaluator")).toList();
    }

    public synchronized List<LlmRequest> interviewerRequests() {
        return requests.stream().filter(r -> !r.messages().get(0).content().contains("You are the evaluator")).toList();
    }

    @TestConfiguration
    public static class Config {
        @Bean
        @Primary
        FakeLlm fakeLlm() {
            return new FakeLlm();
        }
    }
}
