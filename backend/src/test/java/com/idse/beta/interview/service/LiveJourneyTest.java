package com.idse.beta.interview.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.idse.beta.account.service.AccountService;
import com.idse.beta.evaluation.service.EvaluationService;
import com.idse.beta.evaluation.service.EvaluationView;
import com.idse.beta.llm.LlmClient;
import com.idse.beta.llm.LlmMessage;
import com.idse.beta.skillcard.service.SkillCardService;

/**
 * The whole user journey against the REAL model (opt-in, LIVE_LLM=true): sign up, Goal, a Drill whose
 * answers are written by the model itself as a strong and as a clueless candidate, the result and the Skill
 * Card. Prints what happened, so the team can read the questions and the verdicts.
 * Run from backend/ with LLM_BASE_URL, LLM_API_KEY, LLM_MODEL set:
 * <pre>LIVE_LLM=true mvn test -Dtest=LiveJourneyTest</pre>
 */
@EnabledIfEnvironmentVariable(named = "LIVE_LLM", matches = "true")
@SpringBootTest(properties = {
        "llm.base-url=${LLM_BASE_URL}", "llm.api-key=${LLM_API_KEY}", "llm.model=${LLM_MODEL:qwen2.5-72b}",
        "llm.timeout-seconds=90", "interview.interviewer-model=${LLM_MODEL:qwen2.5-72b}",
        "interview.evaluator-model=${LLM_MODEL:qwen2.5-72b}" })
class LiveJourneyTest {

    @Autowired
    InterviewService drills;
    @Autowired
    EvaluationService evaluations;
    @Autowired
    AccountService accounts;
    @Autowired
    SkillCardService skillCards;
    @Autowired
    LlmClient llm;

    @Test
    void aStrongAndAWeakCandidateGetDifferentLevelsAndTheSkillCardShowsThem() throws Exception {
        String strong = run("React", "an experienced senior developer who answers precisely, mentions trade-offs and gives short examples");
        String weak = run("SQL", "a beginner who has never used it: every answer is one short sentence that is confidently WRONG or confused, never correct");

        System.out.println("STRONG React -> " + strong);
        System.out.println("WEAK SQL -> " + weak);
        List<String> scale = com.idse.beta.account.service.Goal.LEVELS;
        assertThat(scale.indexOf(strong)).as("strong candidate: " + strong).isGreaterThan(scale.indexOf(weak));
    }

    /** Runs a whole Drill with model-written answers; returns the level. */
    private String run(String technology, String persona) throws Exception {
        UUID user = accounts.register("live" + UUID.randomUUID().toString().substring(0, 8), "Password123!", null).id();
        accounts.setGoal(user, "Frontend", "Mid-level");
        SessionView s = drills.start(user, technology, 8);
        System.out.println("=== " + technology + " (" + persona + ")");
        while (s.status() == SessionView.Status.ACTIVE) {
            SessionView.ShownMessage question = s.messages().get(s.messages().size() - 1);
            String answer = llm.chat(LlmClient.LlmRequest.text(null, List.of(
                    LlmMessage.system("You play " + persona + ". Answer the interview question in at most 3 sentences. "
                            + "Reply with the answer only."),
                    LlmMessage.user(question.content()))));
            System.out.println("Q" + s.questionNumber() + " [" + question.difficulty() + ", " + question.depth() + "]: " + question.content());
            System.out.println("A: " + answer);
            s = drills.answer(user, s.id(), answer.length() > 1900 ? answer.substring(0, 1900) : answer, false);
        }
        EvaluationView result = null;
        for (int i = 0; i < 90; i++) {
            result = evaluations.find(user, s.id()).orElseThrow();
            if (result.status() != EvaluationView.Status.PENDING) {
                break;
            }
            Thread.sleep(2000);
        }
        System.out.println("RESULT: " + result);
        assertThat(result.status()).isEqualTo(EvaluationView.Status.DONE);
        var skill = skillCards.card(user).skills().stream().filter(k -> k.technology().equals(technology)).findFirst().orElseThrow();
        assertThat(skill.level()).isEqualTo(result.result().level());
        return result.result().level();
    }
}
