package com.idse.beta.resume.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

import com.idse.beta.resume.repository.ResumeClaimEntity;
import com.idse.beta.resume.repository.ResumeClaimEntity.Verdict;
import com.idse.beta.resume.repository.ResumeReportEntity;
import com.idse.beta.resume.repository.ResumeReportEntity.Status;
import com.idse.beta.resume.repository.ResumeReportRepository;
import com.idse.beta.resume.service.ClaimData.AnsweredClaim;
import com.idse.beta.resume.service.ClaimData.AnsweredQuestion;
import com.idse.beta.resume.service.ClaimData.ClaimVerdict;

/**
 * Evaluates a submitted report in the background, so sending the answers returns at once. Three steps:
 * read what the model needs (short transaction), call the model (no transaction), store the verdicts
 * (short transaction). The model sees the answers as data and its verdicts are validated first.
 */
@Component
class ResumeEvaluator {

    private static final Logger log = LoggerFactory.getLogger(ResumeEvaluator.class);

    /** What the model needs, read from the database. */
    private record Input(String cvText, List<AnsweredClaim> claims) {
    }

    private final ResumeReportRepository reports;
    private final ResumeAgent agent;
    private final TransactionTemplate tx;
    private final Clock clock;

    ResumeEvaluator(ResumeReportRepository reports, ResumeAgent agent, PlatformTransactionManager transactions, Clock clock) {
        this.reports = reports;
        this.agent = agent;
        this.tx = new TransactionTemplate(transactions);
        this.clock = clock;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onSubmitted(ResumeSubmitted event) {
        evaluate(event.reportId());
    }

    void evaluate(UUID reportId) {
        Input input = tx.execute(status -> read(reportId));
        if (input == null) {
            return; // deleted meanwhile, or not waiting for an evaluation
        }
        try {
            List<ClaimVerdict> verdicts = agent.evaluate(input.cvText(), input.claims());
            tx.executeWithoutResult(status -> store(reportId, verdicts));
        } catch (ResumeUnavailableException e) {
            log.warn("Resume evaluation of {} failed: {}", reportId, e.getMessage());
            tx.executeWithoutResult(status -> reports.findById(reportId).ifPresent(r -> r.failed(e.getMessage(), now())));
        }
    }

    private Input read(UUID reportId) {
        ResumeReportEntity report = reports.findById(reportId).orElse(null);
        if (report == null || report.getStatus() != Status.EVALUATING) {
            return null;
        }
        List<AnsweredClaim> claims = report.getClaims().stream().map(c -> new AnsweredClaim(c.getSeq(), c.getTechnology(), c.getLabel(),
                c.getClaimedLevel(), c.getQuestions().stream()
                        .map(q -> new AnsweredQuestion(q.getSeq(), q.getQuestionText(), q.getAnswer() == null ? "" : q.getAnswer()))
                        .toList())).toList();
        return new Input(report.getCvText(), claims);
    }

    private void store(UUID reportId, List<ClaimVerdict> verdicts) {
        ResumeReportEntity report = reports.findById(reportId).orElse(null);
        if (report == null || report.getStatus() != Status.EVALUATING) {
            return; // deleted or retried meanwhile
        }
        Map<Integer, ClaimVerdict> bySeq = verdicts.stream().collect(Collectors.toMap(ClaimVerdict::claim, v -> v));
        for (ResumeClaimEntity claim : report.getClaims()) {
            ClaimVerdict v = bySeq.get(claim.getSeq());
            claim.verdict(Verdict.valueOf(v.verdict()), v.assessedLevel(), v.feedback(), v.cites());
        }
        report.done(now());
    }

    private OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }
}
