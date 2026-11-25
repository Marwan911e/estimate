package com.idse.beta.interview.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.idse.beta.account.service.AccountService;
import com.idse.beta.account.service.Goal;
import com.idse.beta.assessment.service.AssessmentTemplateService;
import com.idse.beta.assessment.service.TemplateView;
import com.idse.beta.interview.repository.InterviewSessionEntity;
import com.idse.beta.interview.repository.InterviewSessionEntity.Status;
import com.idse.beta.interview.repository.InterviewSessionRepository;
import com.idse.beta.interview.repository.TranscriptEntryEntity;
import com.idse.beta.interview.repository.TranscriptEntryEntity.Kind;
import com.idse.beta.interview.repository.TranscriptEntryRepository;
import com.idse.beta.interview.service.InterviewerAgent.Action;
import com.idse.beta.interview.service.InterviewerAgent.Drill;

/**
 * Public contract of the interview feature: runs Drills (PDR-003) on the server.
 *
 * <p>A Drill is one technology, {@link InterviewRules#QUESTION_COUNTS 8, 10 or 12} questions (the user
 * chooses), measured against the user's Goal. Every step is appended to the Drill's transcript (an append-only ledger), so a
 * reload restores it and the browser cannot rewrite history. Questions come from the
 * {@link InterviewerAgent}; when the last question is answered an {@link InterviewFinishedEvent}
 * is published and the evaluation feature grades the transcript separately.
 */
@Service
public class InterviewService {

    /** The answer stored when the candidate presses Pass. */
    public static final String PASSED_ANSWER = "(passed)";

    private final InterviewSessionRepository sessions;
    private final TranscriptEntryRepository transcript;
    private final InterviewerAgent interviewer;
    private final AccountService accounts;
    private final AssessmentTemplateService templates;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    InterviewService(InterviewSessionRepository sessions, TranscriptEntryRepository transcript, InterviewerAgent interviewer,
            AccountService accounts, AssessmentTemplateService templates, ApplicationEventPublisher events, Clock clock) {
        this.sessions = sessions;
        this.transcript = transcript;
        this.interviewer = interviewer;
        this.accounts = accounts;
        this.templates = templates;
        this.events = events;
        this.clock = clock;
    }

    /** Starts a Drill on one technology and asks question 1. The user needs a Goal first. */
    @Transactional
    public SessionView start(UUID userId, String rawTechnology, Integer chosenQuestionCount) {
        Goal goal = accounts.goal(userId).orElseThrow(() -> new InvalidInterviewException("Set your Goal before the first Drill."));
        String technology = InterviewRules.technology(rawTechnology);
        int questionCount = InterviewRules.questionCount(chosenQuestionCount);
        String owner = userId.toString();
        OffsetDateTime startOfDay = now().withOffsetSameInstant(ZoneOffset.UTC).toLocalDate().atStartOfDay().atOffset(ZoneOffset.UTC);
        if (sessions.countByOwnerIdAndCreatedAtGreaterThanEqual(owner, startOfDay) >= InterviewRules.DAILY_DRILL_LIMIT) {
            throw new DailyLimitReachedException(InterviewRules.DAILY_DRILL_LIMIT);
        }
        // Only one open Drill per user: the previous one is closed.
        sessions.findFirstByOwnerIdAndStatusInOrderByCreatedAtDesc(owner, List.of(Status.ACTIVE, Status.FINISHED))
                .ifPresent(previous -> previous.close(now()));

        // The blueprint (TDR-006): turn budget and starting scenarios. The rubric stays with the evaluator.
        TemplateView template = templates.forTechnology(technology);
        // The template budget is for a default-length Drill; extra questions do not shrink the spare turns.
        int spareTurns = Math.max(0, template.maxTurns() - InterviewRules.DEFAULT_QUESTIONS);
        int maxTurns = questionCount + spareTurns;
        var session = sessions.save(new InterviewSessionEntity(UUID.randomUUID(), owner, technology,
                questionCount, maxTurns, goal.role(), goal.level(), now()));
        var first = interviewer.ask(drill(session, template.scenarios()), List.of(), false, true);
        append(session, 1, Kind.QUESTION, 1, first.question(), first.depth(), first.difficulty());
        return view(session);
    }

    /** The user's latest open or finished Drill, to restore it after a reload. */
    @Transactional(readOnly = true)
    public Optional<SessionView> current(UUID userId) {
        return sessions.findFirstByOwnerIdAndStatusInOrderByCreatedAtDesc(userId.toString(), List.of(Status.ACTIVE, Status.FINISHED))
                .map(this::view);
    }

    @Transactional(readOnly = true)
    public SessionView get(UUID userId, UUID sessionId) {
        return view(owned(userId, sessions.findById(sessionId)));
    }

    /** Answers (or passes) the open question and returns the Drill with the next question. */
    @Transactional
    public SessionView answer(UUID userId, UUID sessionId, String text, boolean pass) {
        var session = active(userId, sessionId);
        String content = pass ? PASSED_ANSWER : InterviewRules.answer(text);
        Transcript state = replay(session);
        int open = state.answered() + 1;
        int seq = state.nextSeq();
        boolean last = open == session.getQuestionCount();
        TranscriptEntryEntity openQuestion = state.openQuestion();

        if (pass && last) {
            append(session, seq, Kind.ANSWER, open, content, null, null);
            return finish(session);
        }
        List<InterviewMessage> conversation = new ArrayList<>(state.conversation());
        conversation.add(InterviewMessage.answer(content));
        var reply = interviewer.ask(drill(session), conversation, pass, state.hasSpareTurn());

        if (reply.action() == Action.REPEAT) {
            // Not an answer: kept in the ledger, but it does not count. Same question, same depth.
            append(session, seq, Kind.NOT_COUNTED, open, content, null, null);
            append(session, seq + 1, Kind.REPEAT, open, reply.question(), openQuestion.getDepth(), openQuestion.getDifficulty());
            return view(session);
        }
        append(session, seq, Kind.ANSWER, open, content, null, null);
        if (last) {
            return finish(session);
        }
        append(session, seq + 1, Kind.QUESTION, open + 1, reply.question(), reply.depth(), reply.difficulty());
        return view(session);
    }

    /** "Previous question": reopens the last answered question. Appends a BACK entry. */
    @Transactional
    public SessionView back(UUID userId, UUID sessionId) {
        var session = active(userId, sessionId);
        Transcript state = replay(session);
        if (state.answered() == 0) {
            throw new InvalidInterviewException("There is no previous question yet.");
        }
        if (!state.hasSpareTurn()) {
            throw new InvalidInterviewException(
                    "You cannot go back any more in this Drill. Answer the question or press Pass.");
        }
        append(session, state.nextSeq(), Kind.BACK, state.answered(), "", null, null);
        return view(session);
    }

    /**
     * Publishes the finished event of a finished Drill again, so the evaluation feature can grade it
     * once more from the stored transcript (retry of a failed evaluation). Owner only.
     */
    @Transactional
    public void republishFinished(UUID userId, UUID sessionId) {
        var session = owned(userId, sessions.findForUpdate(sessionId));
        if (session.getStatus() != Status.FINISHED) {
            throw new InvalidInterviewException("This Drill is not finished.");
        }
        events.publishEvent(finishedEvent(session));
    }

    /** Leaves the Drill: it is not restored on reload any more. */
    @Transactional
    public void close(UUID userId, UUID sessionId) {
        owned(userId, sessions.findForUpdate(sessionId)).close(now());
    }

    private SessionView finish(InterviewSessionEntity session) {
        session.finish(now());
        // Handled by the evaluation feature: a PENDING row in this transaction, the evaluator after commit.
        events.publishEvent(finishedEvent(session));
        return view(session);
    }

    private InterviewFinishedEvent finishedEvent(InterviewSessionEntity session) {
        return new InterviewFinishedEvent(session.getId(), session.getOwnerId(), session.getTechnology(),
                session.getGoalRole(), session.getGoalLevel(), session.getQuestionCount(), replay(session).answeredQuestions());
    }

    private Transcript replay(InterviewSessionEntity session) {
        int spareTurns = session.getMaxTurns() - session.getQuestionCount();
        return Transcript.replay(transcript.findBySessionIdOrderBySeq(session.getId()), spareTurns);
    }

    /** Scenarios are only offered for question 1; later turns work from the dialogue. */
    private static Drill drill(InterviewSessionEntity s) {
        return drill(s, List.of());
    }

    private static Drill drill(InterviewSessionEntity s, List<String> scenarios) {
        return new Drill(s.getTechnology(), s.getGoalRole(), s.getGoalLevel(), s.getQuestionCount(), scenarios);
    }

    private InterviewSessionEntity active(UUID userId, UUID sessionId) {
        var session = owned(userId, sessions.findForUpdate(sessionId));
        if (session.getStatus() != Status.ACTIVE) {
            throw new InvalidInterviewException("This Drill is already finished.");
        }
        return session;
    }

    private static InterviewSessionEntity owned(UUID userId, Optional<InterviewSessionEntity> session) {
        return session.filter(s -> s.getOwnerId().equals(userId.toString())).orElseThrow(SessionNotFoundException::new);
    }

    private void append(InterviewSessionEntity session, int seq, Kind kind, int questionNumber, String content, String depth,
            String difficulty) {
        transcript.save(new TranscriptEntryEntity(session.getId(), seq, kind, questionNumber, content, depth, difficulty, now()));
    }

    private SessionView view(InterviewSessionEntity session) {
        Transcript state = replay(session);
        boolean finished = session.getStatus() == Status.FINISHED;
        return new SessionView(session.getId(), session.getTechnology(), session.getGoalRole(), session.getGoalLevel(),
                session.getQuestionCount(), SessionView.Status.valueOf(session.getStatus().name()),
                finished ? session.getQuestionCount() + 1 : state.answered() + 1,
                state.answered(), state.shown(), state.draft());
    }

    private OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }
}
