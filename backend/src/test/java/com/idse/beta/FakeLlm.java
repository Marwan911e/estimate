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
 * Interviewer: ASKs "Question N of the drill" at Junior with no judgement (counts as weak, so the server's
 * staircase also stays at Junior), or DONE at the end, unless a reply is queued.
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

    /** Default reply of the resume claim extraction: a catalog claim (Docker) and a non-catalog one (Jest). */
    public static final String VALID_CLAIMS = """
            {"claims":[
              {"technology":"Docker","claim":"Docker based CI pipelines","claimedLevel":"Mid-level",
               "questions":["How do you keep Docker images small?","How would you debug a container that exits at start?"]},
              {"technology":"","claim":"Jest unit testing setup","claimedLevel":"Junior",
               "questions":["What is the difference between a mock and a spy in Jest?","How do you test an async function in Jest?"]}]}""";

    private static final Pattern CLAIM_NUMBER = Pattern.compile("\"claim\":(\\d+)");
    private static final Pattern ASK = Pattern.compile("(?i)ask question (\\d+) of");

    public final List<LlmRequest> requests = new ArrayList<>();
    public final Deque<String> interviewerReplies = new ArrayDeque<>();
    public final Deque<String> evaluatorReplies = new ArrayDeque<>();
    /** A queued technology-check reply that makes the model unavailable. */
    public static final String UNAVAILABLE = "(unavailable)";
    /** Replies of the technology name check; by default every name is real, spelled as typed. */
    public final Deque<String> technologyReplies = new ArrayDeque<>();
    /** Replies of the resume agent (claim extraction and verdicts), in call order. */
    public final Deque<String> resumeReplies = new ArrayDeque<>();
    /** How long the fake model says one call may take (see LlmClient.timeoutFor); tests raise it to test the request budget. */
    public volatile java.time.Duration timeout = java.time.Duration.ofSeconds(5);

    public synchronized void reset() {
        requests.clear();
        interviewerReplies.clear();
        evaluatorReplies.clear();
        resumeReplies.clear();
        timeout = java.time.Duration.ofSeconds(5);
        technologyReplies.clear();
    }

    @Override
    public java.time.Duration timeoutFor(LlmRequest request) {
        return timeout;
    }

    /** A JSON reply of the interviewer agent. */
    public static String interviewer(String action, String question) {
        return "{\"action\":\"" + action + "\",\"question\":\"" + question
                + "\",\"depth\":\"one sentence\",\"difficulty\":\"Junior\"}";
    }

    /** A JSON reply of the interviewer agent with its difficulty and its judgement of the last answer. */
    public static String interviewer(String question, String difficulty, String lastAnswer) {
        return "{\"action\":\"ASK\",\"question\":\"" + question + "\",\"depth\":\"a short explanation\",\"difficulty\":\""
                + difficulty + "\",\"lastAnswer\":\"" + lastAnswer + "\"}";
    }

    /** A multiple-choice reply of the interviewer agent (options "A" to "D"). */
    public static String choice(String question, String difficulty, String lastAnswer) {
        return "{\"action\":\"ASK\",\"question\":\"" + question + "\",\"format\":\"choice\",\"options\":[\"A\",\"B\",\"C\",\"D\"],"
                + "\"depth\":\"choose one\",\"difficulty\":\"" + difficulty + "\",\"lastAnswer\":\"" + lastAnswer + "\"}";
    }

    @Override
    public String chat(LlmRequest request) {
        Gate held = gate;
        if (held != null && !request.messages().get(0).content().contains("You are the evaluator") && !isTechnologyCheck(request)) {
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
        if (isTechnologyCheck(request)) {
            // Names reaching the model passed the custom-name rule: no quotes or backslashes to escape.
            String typed = request.messages().get(1).content().replaceAll("</?candidate_answer>", "");
            String reply = technologyReplies.isEmpty() ? "{\"real\":true,\"name\":\"" + typed + "\",\"suggestion\":null}" : technologyReplies.poll();
            if (UNAVAILABLE.equals(reply)) {
                throw new com.idse.beta.llm.LlmUnavailableException("model down");
            }
            return reply;
        }
        if (system.contains("You extract skill claims")) {
            return resumeReplies.isEmpty() ? VALID_CLAIMS : resumeReplies.poll();
        }
        if (system.contains("You are the resume evaluator")) {
            return resumeReplies.isEmpty() ? holdsUpEverything(request.messages().get(1).content()) : resumeReplies.poll();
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

    /** A valid verdict list for every claim number found in the evaluator's user message: all hold up. */
    private static String holdsUpEverything(String userMessage) {
        var verdicts = new ArrayList<String>();
        Matcher m = CLAIM_NUMBER.matcher(userMessage);
        while (m.find()) {
            verdicts.add("{\"claim\":" + m.group(1) + ",\"verdict\":\"HOLDS_UP\",\"assessedLevel\":\"Mid-level\","
                    + "\"feedback\":\"Concrete, correct answers.\",\"cites\":[1]}");
        }
        return "{\"claims\":[" + String.join(",", verdicts) + "]}";
    }

    private static boolean isTechnologyCheck(LlmRequest r) {
        return r.messages().get(0).content().contains("You check technology names");
    }

    /** Requests of the technology name check. */
    public synchronized List<LlmRequest> technologyRequests() {
        return requests.stream().filter(FakeLlm::isTechnologyCheck).toList();
    }

    private static boolean isResume(LlmRequest r) {
        String system = r.messages().get(0).content();
        return system.contains("You extract skill claims") || system.contains("You are the resume evaluator");
    }

    /** Requests of the resume agent: claim extraction and evaluation. */
    public synchronized List<LlmRequest> resumeRequests() {
        return requests.stream().filter(FakeLlm::isResume).toList();
    }

    public synchronized List<LlmRequest> evaluatorRequests() {
        return requests.stream().filter(r -> r.messages().get(0).content().contains("You are the evaluator")).toList();
    }

    public synchronized List<LlmRequest> interviewerRequests() {
        return requests.stream().filter(r -> !r.messages().get(0).content().contains("You are the evaluator") && !isResume(r)
                && !isTechnologyCheck(r)).toList();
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
