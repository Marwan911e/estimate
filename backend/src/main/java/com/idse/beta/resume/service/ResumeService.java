package com.idse.beta.resume.service;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.idse.beta.account.service.AccountDeletedEvent;
import com.idse.beta.account.service.Goal;
import com.idse.beta.config.ModelCallLimiter;
import com.idse.beta.interview.service.TopicCatalog;
import com.idse.beta.resume.repository.ResumeClaimEntity;
import com.idse.beta.resume.repository.ResumeClaimEntity.Verdict;
import com.idse.beta.resume.repository.ResumeQuestionEntity;
import com.idse.beta.resume.repository.ResumeReportEntity;
import com.idse.beta.resume.repository.ResumeReportEntity.Status;
import com.idse.beta.resume.repository.ResumeReportRepository;
import com.idse.beta.resume.service.ClaimData.ExtractedClaim;

/**
 * Public contract of the resume feature (PDR-004): the optional Resume Report. The user confirms the
 * text of the CV, the model lists every technical claim with two questions each, the user answers, and
 * a background evaluator gives a verdict per claim (confirmed or not confirmed) from the answers only.
 * The CV text, claims, answers and verdicts are stored with the account and deleted with it. A "holds
 * up" verdict on a catalog technology also shows on the Skill Card (see {@link #verifiedSkills}).
 */
@Service
public class ResumeService {

    private static final Logger log = LoggerFactory.getLogger(ResumeService.class);
    /** An evaluation still EVALUATING after this long lost its background job (for example a restart). */
    static final Duration STALE_AFTER = Duration.ofMinutes(10);

    public enum ReportStatus {
        AWAITING_ANSWERS,
        EVALUATING,
        DONE,
        FAILED
    }

    /** The text of a PDF, to show to the user before it is sent. */
    public record ExtractedCv(String text, int pages) {
    }

    public record QuestionView(UUID id, int number, String text, String answer) {
    }

    /**
     * One claim. {@code technology} is a catalog name or null; {@code skill} is the name to show, which may be
     * a technology outside the catalog (null on reports from before it was stored). {@code verdict},
     * {@code assessedLevel}, {@code feedback} and {@code cited} are null until evaluated.
     */
    public record ClaimView(UUID id, int number, String technology, String skill, String label, String claimedLevel,
            List<QuestionView> questions, String verdict, String assessedLevel, String feedback, List<Integer> cited) {
    }

    /** A report as the owner may see it. The CV text is stored but not part of the view. */
    public record ReportView(UUID id, ReportStatus status, String error, OffsetDateTime createdAt, List<ClaimView> claims) {
    }

    public record ReportSummary(UUID id, ReportStatus status, OffsetDateTime createdAt, int claims, int holdsUp) {
    }

    /** An answer to a question; blank or null means skipped. */
    public record AnswerInput(UUID questionId, String answer) {
    }

    /** A technology whose claim held up, for the Skill Card. The level never exceeds {@link ResumeRules#SKILL_CARD_LEVEL_CAP}. */
    public record VerifiedSkill(String technology, String level, String confidence, UUID reportId, OffsetDateTime when) {
    }

    private final ResumeReportRepository reports;
    private final CvReader reader;
    private final ResumeAgent agent;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate tx;
    private final ModelCallLimiter limiter;
    private final Clock clock;

    ResumeService(ResumeReportRepository reports, CvReader reader, ResumeAgent agent, ApplicationEventPublisher events,
            PlatformTransactionManager transactions, ModelCallLimiter limiter, Clock clock) {
        this.reports = reports;
        this.reader = reader;
        this.agent = agent;
        this.events = events;
        this.tx = new TransactionTemplate(transactions);
        this.limiter = limiter;
        this.clock = clock;
    }

    /** Reads the text of an uploaded PDF in memory. Nothing is stored and nothing is sent to the model yet. */
    public ExtractedCv extractText(byte[] pdf) {
        CvReader.CvText cv = reader.read(pdf);
        return new ExtractedCv(cv.text(), cv.pages());
    }

    /** Creates a report from the text the user confirmed: the model finds the claims and writes their questions. */
    public ReportView createReport(UUID userId, String rawText) {
        String text = reader.clean(rawText);
        String owner = userId.toString();
        OffsetDateTime startOfDay = now().withOffsetSameInstant(ZoneOffset.UTC).toLocalDate().atStartOfDay().atOffset(ZoneOffset.UTC);
        if (reports.countByOwnerIdAndCreatedAtGreaterThanEqual(owner, startOfDay) >= ResumeRules.DAILY_REPORT_LIMIT) {
            throw new ResumeLimitException();
        }

        limiter.check(userId); // burst limit: creating a report calls the model
        List<ExtractedClaim> claims = agent.extractClaims(text); // the model call holds no transaction

        return tx.execute(status -> {
            var report = new ResumeReportEntity(UUID.randomUUID(), owner, text, agent.model(), now());
            int seq = 1;
            for (ExtractedClaim c : claims) {
                var claim = new ResumeClaimEntity(report, seq++, c.technology(), c.label(), c.claimedLevel());
                c.questions().forEach(claim::addQuestion);
                report.addClaim(claim);
            }
            return view(reports.save(report));
        });
    }

    /** Stores the answers and starts the evaluation. Only once per report. */
    @Transactional
    public ReportView submitAnswers(UUID userId, UUID reportId, List<AnswerInput> answers) {
        ResumeReportEntity report = owned(userId, reportId);
        if (report.getStatus() != Status.AWAITING_ANSWERS) {
            throw new ReportStateException("The answers of this report were already sent.");
        }
        Map<UUID, ResumeQuestionEntity> questions = new HashMap<>();
        report.getClaims().forEach(c -> c.getQuestions().forEach(q -> questions.put(q.getId(), q)));

        for (AnswerInput input : answers == null ? List.<AnswerInput>of() : answers) {
            ResumeQuestionEntity question = input == null ? null : questions.get(input.questionId());
            if (question == null) {
                throw new InvalidResumeException("One of the answers does not belong to this report.");
            }
            question.answer(cleanAnswer(input.answer()));
        }
        boolean anyAnswer = questions.values().stream().anyMatch(q -> q.getAnswer() != null);
        if (anyAnswer) {
            report.submitted(now());
            events.publishEvent(new ResumeSubmitted(reportId)); // the evaluator starts after this commits
        } else {
            // Nothing was answered, so nothing is shown. No model call is needed.
            report.getClaims().forEach(c -> c.verdict(Verdict.NOT_SHOWN, "Beginner", "No question was answered, so this claim was not shown.", List.of()));
            report.done(now());
        }
        return view(report);
    }

    @Transactional(readOnly = true)
    public ReportView get(UUID userId, UUID reportId) {
        return view(owned(userId, reportId));
    }

    @Transactional(readOnly = true)
    public List<ReportSummary> list(UUID userId) {
        return reports.findByOwnerIdOrderByCreatedAtDesc(userId.toString()).stream()
                .map(r -> new ReportSummary(r.getId(), ReportStatus.valueOf(r.getStatus().name()), r.getCreatedAt(), r.getClaims().size(),
                        (int) r.getClaims().stream().filter(c -> ResumeRules.outcome(c) == Verdict.HOLDS_UP).count()))
                .toList();
    }

    /** Evaluates a failed report again from the stored answers. */
    @Transactional
    public ReportView retry(UUID userId, UUID reportId) {
        ResumeReportEntity report = owned(userId, reportId);
        if (report.getStatus() != Status.FAILED) {
            throw new ReportStateException("Only a failed evaluation can be retried.");
        }
        report.submitted(now());
        events.publishEvent(new ResumeSubmitted(reportId));
        return view(report);
    }

    /** Deletes the report with its CV text, claims, answers and verdicts. */
    @Transactional
    public void delete(UUID userId, UUID reportId) {
        reports.delete(owned(userId, reportId));
    }

    /**
     * The technologies whose claim held up in the user's reports, newest report first, for the Skill Card.
     * The level is what the answers showed, capped at {@link ResumeRules#SKILL_CARD_LEVEL_CAP}, and the
     * confidence is always "low": two short answers are weak evidence.
     */
    @Transactional(readOnly = true)
    public List<VerifiedSkill> verifiedSkills(UUID userId) {
        Map<String, VerifiedSkill> byTechnology = new LinkedHashMap<>();
        for (ResumeReportEntity report : reports.findByOwnerIdOrderByCreatedAtDesc(userId.toString())) {
            if (report.getStatus() != Status.DONE) {
                continue;
            }
            for (ResumeClaimEntity claim : report.getClaims()) {
                String technology = TopicCatalog.resolve(claim.getTechnology()).orElse(null); // catalog technologies only
                if (ResumeRules.outcome(claim) == Verdict.HOLDS_UP && technology != null) {
                    String level = Goal.rank(claim.getAssessedLevel()) > Goal.rank(ResumeRules.SKILL_CARD_LEVEL_CAP)
                            ? ResumeRules.SKILL_CARD_LEVEL_CAP : claim.getAssessedLevel();
                    VerifiedSkill skill = new VerifiedSkill(technology, level, "low", report.getId(), report.getCompletedAt());
                    byTechnology.putIfAbsent(technology, skill); // reports are newest first: the newest wins
                }
            }
        }
        return new ArrayList<>(byTechnology.values());
    }

    /** Account deletion (TDR-002): the user's reports go, with their CV text. */
    @EventListener
    public void deleteReportsOf(AccountDeletedEvent deleted) {
        reports.deleteByOwnerId(deleted.userId().toString());
    }

    /** On startup: an evaluation still running after ten minutes cannot be running any more. */
    @EventListener(ApplicationReadyEvent.class)
    public void failStaleOnStartup() {
        int n = failStale(STALE_AFTER);
        if (n > 0) {
            log.warn("Marked {} stale resume evaluations as failed", n);
        }
    }

    /** Marks reports EVALUATING for longer than {@code olderThan} as FAILED, so the user can retry. */
    @Transactional
    public int failStale(Duration olderThan) {
        var stale = reports.findByStatusAndSubmittedAtBefore(Status.EVALUATING, now().minus(olderThan));
        stale.forEach(r -> r.failed("The evaluation was interrupted. Please retry.", now()));
        reports.saveAll(stale);
        return stale.size();
    }

    private ResumeReportEntity owned(UUID userId, UUID reportId) {
        return reports.findById(reportId).filter(r -> r.getOwnerId().equals(userId.toString()))
                .orElseThrow(ReportNotFoundException::new);
    }

    /** Control characters removed, at most 1000 characters; blank = skipped (null). */
    private static String cleanAnswer(String raw) {
        String text = raw == null ? "" : raw.replaceAll("[\\p{Cc}&&[^\\n\\t]]", "").strip();
        if (text.length() > ResumeRules.MAX_ANSWER_CHARS) {
            throw new InvalidResumeException("Answers can be at most " + ResumeRules.MAX_ANSWER_CHARS + " characters.");
        }
        return text.isEmpty() ? null : text;
    }

    private ReportView view(ResumeReportEntity r) {
        List<ClaimView> claims = r.getClaims().stream().map(c -> new ClaimView(c.getId(), c.getSeq(),
                TopicCatalog.resolve(c.getTechnology()).orElse(null), c.getTechnology(), c.getLabel(),
                c.getClaimedLevel(),
                c.getQuestions().stream().map(q -> new QuestionView(q.getId(), q.getSeq(), q.getQuestionText(), q.getAnswer())).toList(),
                verdictName(c), c.getAssessedLevel(), c.getFeedback(), cited(c))).toList();
        return new ReportView(r.getId(), ReportStatus.valueOf(r.getStatus().name()), r.getError(), r.getCreatedAt(), claims);
    }

    private static String verdictName(ResumeClaimEntity c) {
        Verdict verdict = ResumeRules.outcome(c);
        return verdict == null ? null : verdict.name();
    }

    private static List<Integer> cited(ResumeClaimEntity c) {
        if (c.getCited() == null || c.getCited().isBlank()) {
            return c.getVerdict() == null ? null : List.of();
        }
        return java.util.Arrays.stream(c.getCited().split(",")).map(Integer::valueOf).toList();
    }

    private OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }
}
