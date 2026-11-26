package com.idse.beta;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;

import com.idse.beta.account.service.AccountService;
import com.idse.beta.evaluation.service.EvaluationService;
import com.idse.beta.evaluation.service.EvaluationView;
import com.idse.beta.interview.service.InterviewRules;
import com.idse.beta.interview.service.InterviewService;
import com.idse.beta.interview.service.SessionView;
import com.idse.beta.resume.service.ResumeService;
import com.idse.beta.resume.service.ResumeService.AnswerInput;
import com.idse.beta.resume.service.ResumeService.ReportStatus;
import com.idse.beta.resume.service.ResumeService.ReportView;

/**
 * The app on REAL PostgreSQL (the other tests use H2). Runs only when POSTGRES_TEST_URL is set, which the
 * GitLab CI backend job does with a postgres service. It proves what H2 cannot: all Flyway migrations
 * including db/postgres apply, Hibernate's schema validation passes against the real schema, the
 * append-only trigger on transcript_entry blocks UPDATE, and a Drill (with its row locks) and a Resume
 * Report work. Locally:
 * <pre>docker run -d --rm --name estimate-pgtest -e POSTGRES_PASSWORD=estimate -e POSTGRES_USER=estimate \
 *   -e POSTGRES_DB=estimate -p 127.0.0.1:55432:5432 postgres:17-alpine
 * POSTGRES_TEST_URL=jdbc:postgresql://localhost:55432/estimate mvn test -Dtest=PostgresIntegrationTest</pre>
 */
@EnabledIfEnvironmentVariable(named = "POSTGRES_TEST_URL", matches = ".+")
@SpringBootTest(properties = {
        "spring.datasource.url=${POSTGRES_TEST_URL}",
        "spring.datasource.username=${POSTGRES_TEST_USER:estimate}",
        "spring.datasource.password=${POSTGRES_TEST_PASSWORD:estimate}",
        "spring.datasource.driver-class-name=org.postgresql.Driver",
        "spring.flyway.locations=classpath:db/migration,classpath:db/postgres" })
@Import(FakeLlm.Config.class)
class PostgresIntegrationTest {

    private static final String CV = "Backend developer with 5 years of experience. Built CI pipelines with Docker and GitLab CI, "
            + "wrote the Jest unit testing setup for a React frontend, and ran PostgreSQL in production.";

    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    AccountService accounts;
    @Autowired
    InterviewService drills;
    @Autowired
    EvaluationService evaluations;
    @Autowired
    ResumeService resumes;

    private UUID newUser() {
        UUID id = accounts.register("pg" + UUID.randomUUID().toString().substring(0, 10), "Password123!", null).id();
        accounts.setGoal(id, "Backend", "Mid-level");
        return id;
    }

    @Test
    void allMigrationsAppliedAndTheAppendOnlyTriggerIsInstalled() {
        List<String> migrations = jdbc.queryForList("select version from flyway_schema_history where success order by installed_rank", String.class);
        assertThat(migrations).contains("1", "2", "3", "4", "5", "6", "7");
        assertThat(jdbc.queryForObject("select count(*) from pg_trigger where tgname = 'transcript_entry_append_only'", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void aTranscriptEntryCanNeverBeChangedButGoesWithItsDrill() {
        UUID user = newUser();
        SessionView drill = drills.start(user, "Java", null);
        drills.answer(user, drill.id(), "an answer", false);
        UUID id = drill.id();
        assertThat(jdbc.queryForObject("select count(*) from transcript_entry where session_id = ?", Integer.class, id)).isGreaterThan(1);

        assertThatThrownBy(() -> jdbc.update("update transcript_entry set content = 'rewritten' where session_id = ?", id))
                .isInstanceOf(DataAccessException.class).hasMessageContaining("append-only");

        jdbc.update("delete from interview_session where id = ?", id); // deleting is allowed (account deletion) and cascades
        assertThat(jdbc.queryForObject("select count(*) from transcript_entry where session_id = ?", Integer.class, id)).isZero();
    }

    @Test
    void aWholeDrillWithPreviousQuestionRunsOnPostgresAndTheAccountDeletionRemovesEverything() throws Exception {
        UUID user = newUser();
        SessionView drill = drills.start(user, "Java", null);
        drill = drills.answer(user, drill.id(), "first", false);
        drill = drills.back(user, drill.id());
        for (int i = 0; i < InterviewRules.DEFAULT_QUESTIONS; i++) {
            drill = drills.answer(user, drill.id(), "answer " + i, false);
        }
        assertThat(drill.status()).isEqualTo(SessionView.Status.FINISHED);
        UUID drillId = drill.id();
        EvaluationView result = null;
        for (int i = 0; i < 100; i++) {
            result = evaluations.find(user, drillId).orElseThrow();
            if (result.status() != EvaluationView.Status.PENDING) {
                break;
            }
            Thread.sleep(50);
        }
        assertThat(result.status()).isEqualTo(EvaluationView.Status.DONE);

        ReportView report = resumes.createReport(user, CV);
        var answers = new java.util.ArrayList<AnswerInput>();
        report.claims().forEach(c -> c.questions().forEach(q -> answers.add(new AnswerInput(q.id(), "an answer"))));
        resumes.submitAnswers(user, report.id(), answers);
        ReportView done = null;
        for (int i = 0; i < 100; i++) {
            done = resumes.get(user, report.id());
            if (done.status() != ReportStatus.EVALUATING) {
                break;
            }
            Thread.sleep(50);
        }
        assertThat(done.status()).isEqualTo(ReportStatus.DONE);

        accounts.deleteAccount(user, "Password123!");

        String owner = user.toString();
        assertThat(jdbc.queryForObject("select count(*) from interview_session where owner_id = ?", Integer.class, owner)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from evaluation where owner_id = ?", Integer.class, owner)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from resume_report where owner_id = ?", Integer.class, owner)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from resume_claim where report_id = ?", Integer.class, report.id())).isZero();
        assertThat(jdbc.queryForObject("select count(*) from transcript_entry where session_id = ?", Integer.class, drillId)).isZero();
    }
}
