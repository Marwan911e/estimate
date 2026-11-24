package com.idse.beta.assessment.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;

@DataJpaTest
class AssessmentRepositoriesTest {

    @Autowired AssessmentTemplateRepository templates;
    @Autowired QuestionDefinitionRepository questions;
    @Autowired AssessmentSessionRepository sessions;
    @Autowired TranscriptLogRepository transcripts;
    @Autowired EvaluationScorecardRepository scorecards;
    @Autowired TestEntityManager em;

    private AssessmentTemplate template;

    @BeforeEach
    void setUp() {
        template = templates.save(new AssessmentTemplate("Java", "secret rubric", 6));
    }

    @Test
    void savesAndLoadsTemplate() {
        em.flush();
        em.clear();

        AssessmentTemplate loaded = templates.findById(template.getId()).orElseThrow();

        assertThat(loaded.getId()).isNotNull();
        assertThat(loaded.getTopic()).isEqualTo("Java");
        assertThat(loaded.getHiddenRubric()).isEqualTo("secret rubric");
        assertThat(loaded.getMaxTurns()).isEqualTo(6);
    }

    @Test
    void savesQuestionLinkedToTemplate() {
        QuestionDefinition saved = questions.save(new QuestionDefinition(template, "Explain the JVM memory model"));
        em.flush();
        em.clear();

        assertThat(questions.findById(saved.getId()).orElseThrow().getTemplate().getId()).isEqualTo(template.getId());
        assertThat(questions.findByTemplateId(template.getId())).extracting(QuestionDefinition::getBaseScenario)
                .containsExactly("Explain the JVM memory model");
    }

    @Test
    void newSessionStartsCreatedAtTurnZero() {
        AssessmentSession saved = sessions.save(new AssessmentSession(template, "candidate-1"));
        em.flush();
        em.clear();

        AssessmentSession loaded = sessions.findById(saved.getId()).orElseThrow();

        assertThat(loaded.getStatus()).isEqualTo(SessionStatus.CREATED);
        assertThat(loaded.getCurrentTurn()).isZero();
        assertThat(loaded.getCandidateId()).isEqualTo("candidate-1");
        assertThat(loaded.getTemplate().getId()).isEqualTo(template.getId());
    }

    @Test
    void statusHasTheLifecycleStates() {
        assertThat(SessionStatus.values())
                .containsExactly(SessionStatus.CREATED, SessionStatus.IN_PROGRESS, SessionStatus.EVALUATING, SessionStatus.COMPLETED);
    }

    @Test
    void transcriptIsReturnedInInsertionOrder() {
        AssessmentSession session = sessions.save(new AssessmentSession(template, "c"));
        transcripts.save(new TranscriptLog(session, "assistant", "Q1"));
        transcripts.save(new TranscriptLog(session, "user", "A1"));
        transcripts.save(new TranscriptLog(session, "assistant", "Q2"));
        em.flush();
        em.clear();

        List<TranscriptLog> log = transcripts.findBySessionIdOrderByIdAsc(session.getId());

        assertThat(log).extracting(TranscriptLog::getContent).containsExactly("Q1", "A1", "Q2");
        assertThat(log).extracting(TranscriptLog::getRole).containsExactly("assistant", "user", "assistant");
    }

    @Test
    void savesScorecardForSession() {
        AssessmentSession session = sessions.save(new AssessmentSession(template, "c"));
        scorecards.save(new EvaluationScorecard(session, 82, "{\"level\":\"B2\"}"));
        em.flush();
        em.clear();

        EvaluationScorecard loaded = scorecards.findBySessionId(session.getId()).orElseThrow();

        assertThat(loaded.getOverallScore()).isEqualTo(82);
        assertThat(loaded.getRawJsonReport()).isEqualTo("{\"level\":\"B2\"}");
    }
}
