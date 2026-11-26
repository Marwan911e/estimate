package com.idse.beta.interview.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.idse.beta.account.service.AccountDeletedEvent;
import com.idse.beta.account.service.AccountService;
import com.idse.beta.account.service.Goal;
import com.idse.beta.assessment.service.AssessmentTemplateService;
import com.idse.beta.assessment.service.TemplateView;
import com.idse.beta.config.ModelCallLimiter;
import com.idse.beta.interview.repository.DrillQueueEntity;
import com.idse.beta.interview.repository.DrillQueueRepository;
import com.idse.beta.interview.repository.InterviewSessionEntity;
import com.idse.beta.interview.repository.InterviewSessionEntity.Status;
import com.idse.beta.interview.repository.InterviewSessionRepository;
import com.idse.beta.interview.repository.TranscriptEntryEntity;
import com.idse.beta.interview.repository.TranscriptEntryEntity.Kind;
import com.idse.beta.interview.repository.TranscriptEntryRepository;
import com.idse.beta.interview.service.InterviewerAgent.Action;
import com.idse.beta.interview.service.InterviewerAgent.Drill;
import com.idse.beta.interview.service.InterviewerAgent.Reply;

/**
 * Public contract of the interview feature: runs Drills (PDR-003) on the server.
 *
 * <p>A Drill is one technology, {@link InterviewRules#QUESTION_COUNTS 8, 10 or 12} questions (the user
 * chooses), measured against the user's Goal. Every step is appended to the Drill's transcript (an append-only ledger), so a
 * reload restores it and the browser cannot rewrite history. Questions come from the
 * {@link InterviewerAgent}; when the last question is answered an {@link InterviewFinishedEvent}
 * is published and the evaluation feature grades the transcript separately.
 *
 * <p><b>The model call never runs inside a database transaction (S15).</b> A turn has three steps:
 * (1) a short transaction checks the Drill, marks the turn "in flight" and reads what the model needs;
 * (2) the model is called, holding no connection and no lock; (3) a short transaction re-checks that
 * the Drill is unchanged and appends the result. A second turn that arrives meanwhile is rejected with
 * {@link TurnInProgressException}; a failed call just clears the mark.
 */
@Service
public class InterviewService {

    /** The answer stored when the candidate presses Pass. */
    public static final String PASSED_ANSWER = "(passed)";

    private static final String CHANGED = "This Drill changed while the interviewer was answering. Please reload the page.";

    private final InterviewSessionRepository sessions;
    private final TranscriptEntryRepository transcript;
    private final InterviewerAgent interviewer;
    private final AccountService accounts;
    private final AssessmentTemplateService templates;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate tx;
    private final ModelCallLimiter limiter;
    private final TechnologyCheck technologies;
    private final DrillQueueRepository waiting;
    private final Clock clock;

    InterviewService(InterviewSessionRepository sessions, TranscriptEntryRepository transcript, InterviewerAgent interviewer,
            AccountService accounts, AssessmentTemplateService templates, ApplicationEventPublisher events,
            PlatformTransactionManager transactions, ModelCallLimiter limiter, TechnologyCheck technologies, DrillQueueRepository waiting, Clock clock) {
        this.sessions = sessions;
        this.transcript = transcript;
        this.interviewer = interviewer;
        this.accounts = accounts;
        this.templates = templates;
        this.events = events;
        this.tx = new TransactionTemplate(transactions);
        this.limiter = limiter;
        this.technologies = technologies;
        this.waiting = waiting;
        this.clock = clock;
    }

    /** What the first transaction of a start hands to the model call. */
    private record Started(UUID id, UUID token, Drill drill, List<String> queue) {
    }

    /** Starts a Drill on one technology and asks question 1, leaving the queue as it is. The user needs a Goal first. */
    public SessionView start(UUID userId, String rawTechnology, Integer chosenQuestionCount) {
        return start(userId, rawTechnology, chosenQuestionCount, null);
    }

    /**
     * Starts a Drill and, once it exists, replaces the queue of technologies waiting after it (E15).
     * {@code rawQueue} null keeps the stored queue; an empty list clears it.
     */
    public SessionView start(UUID userId, String rawTechnology, Integer chosenQuestionCount, List<String> rawQueue) {
        Goal goal = accounts.goal(userId).orElseThrow(() -> new InvalidInterviewException("Set your Goal before the first Drill."));
        int questionCount = InterviewRules.questionCount(chosenQuestionCount);
        String technology = technologies.require(userId, rawTechnology); // a model call only for names outside the catalog
        List<String> next = rawQueue == null ? null : InterviewRules.queue(rawQueue, technology);
        limiter.check(userId); // burst limit: a start calls the model
        UUID token = UUID.randomUUID();

        Started started = tx.execute(status -> beginStart(userId, goal, technology, questionCount, token, next));
        Reply first;
        try {
            first = interviewer.ask(started.drill(), List.of(), false, true);
        } catch (RuntimeException e) {
            // Nothing was asked: the Drill never existed (it must not count for the daily limit).
            tx.executeWithoutResult(status -> sessions.deleteById(started.id()));
            throw e;
        }
        return tx.execute(status -> completeStart(userId, started, first));
    }

    private Started beginStart(UUID userId, Goal goal, String technology, int questionCount, UUID token, List<String> next) {
        String owner = userId.toString();
        OffsetDateTime startOfDay = now().withOffsetSameInstant(ZoneOffset.UTC).toLocalDate().atStartOfDay().atOffset(ZoneOffset.UTC);
        if (sessions.countByOwnerIdAndCreatedAtGreaterThanEqual(owner, startOfDay) >= InterviewRules.DAILY_DRILL_LIMIT) {
            throw new DailyLimitReachedException(InterviewRules.DAILY_DRILL_LIMIT);
        }
        // The blueprint (TDR-006): turn budget and starting scenarios. The rubric stays with the evaluator.
        TemplateView template = templates.forTechnology(technology);
        // The template budget is for a default-length Drill; extra questions do not shrink the spare turns.
        int spareTurns = Math.max(0, template.maxTurns() - InterviewRules.DEFAULT_QUESTIONS);
        var session = new InterviewSessionEntity(UUID.randomUUID(), owner, technology, questionCount,
                questionCount + spareTurns, goal.role(), goal.level(), now());
        session.beginTurn(token, now());
        sessions.save(session);
        return new Started(session.getId(), token, drill(session, template.scenarios(), null), next);
    }

    private SessionView completeStart(UUID userId, Started started, Reply first) {
        var session = owned(userId, sessions.findForUpdate(started.id()));
        if (session.getStatus() != Status.ACTIVE || !session.ownsTurn(started.token())) {
            throw new InvalidInterviewException(CHANGED);
        }
        // Only one open Drill per user: the previous one is closed once the new one really exists.
        sessions.findByOwnerIdAndStatusInOrderByCreatedAtDesc(userId.toString(), List.of(Status.ACTIVE, Status.FINISHED))
                .stream().filter(other -> !other.getId().equals(session.getId())).forEach(other -> other.close(now()));
        appendQuestion(session, 1, 1, first);
        session.endTurn();
        if (started.queue() != null) {
            waiting.deleteByOwnerId(userId);
            for (int i = 0; i < started.queue().size(); i++) {
                waiting.save(new DrillQueueEntity(userId, i, started.queue().get(i)));
            }
        }
        return view(session);
    }

    /** The technologies waiting after the current Drill, next first (E15). */
    @Transactional(readOnly = true)
    public List<String> queue(UUID userId) {
        return waiting.findByOwnerIdOrderByPosition(userId).stream().map(DrillQueueEntity::getTechnology).toList();
    }

    /** The user's latest open or finished Drill, to restore it after a reload. */
    @Transactional(readOnly = true)
    public Optional<SessionView> current(UUID userId) {
        // A Drill whose first question is still being asked has no transcript yet and is not restorable.
        return sessions.findByOwnerIdAndStatusInOrderByCreatedAtDesc(userId.toString(), List.of(Status.ACTIVE, Status.FINISHED))
                .stream().filter(s -> transcript.existsBySessionId(s.getId())).findFirst().map(this::view);
    }

    @Transactional(readOnly = true)
    public SessionView get(UUID userId, UUID sessionId) {
        return view(owned(userId, sessions.findById(sessionId)));
    }

    /** What the first transaction of a turn hands to the model call (or the finished Drill, when no call is needed). */
    private record Turn(SessionView done, UUID token, Drill drill, List<InterviewMessage> conversation, boolean mayRepeat,
            int open, int seq, boolean last, String openDepth, String openDifficulty, List<String> openOptions,
            String shownQuestion, boolean lastRepeat, String judgement) {
    }

    /** Answers (or passes) the open question and returns the Drill with the next question. */
    public SessionView answer(UUID userId, UUID sessionId, String text, boolean pass) {
        String content = pass ? PASSED_ANSWER : InterviewRules.answer(text);
        limiter.check(userId); // burst limit: a turn calls the model
        UUID token = UUID.randomUUID();

        Turn turn = tx.execute(status -> beginTurn(userId, sessionId, content, pass, token));
        if (turn.done() != null) {
            return turn.done();
        }
        Reply reply;
        try {
            reply = interviewer.ask(turn.drill(), turn.conversation(), pass, turn.mayRepeat(), turn.judgement());
        } catch (RuntimeException e) {
            tx.executeWithoutResult(status -> releaseTurn(sessionId, token));
            throw e;
        }
        return tx.execute(status -> commitTurn(userId, sessionId, turn, reply, content, pass));
    }

    private Turn beginTurn(UUID userId, UUID sessionId, String content, boolean pass, UUID token) {
        var session = active(userId, sessionId);
        if (session.turnInFlight(now(), InterviewRules.TURN_TIMEOUT)) {
            throw new TurnInProgressException();
        }
        Transcript state = replay(session);
        int open = state.answered() + 1;
        int seq = state.nextSeq();
        boolean last = open == session.getQuestionCount();
        TranscriptEntryEntity openQuestion = state.openQuestion();
        if (!pass) {
            InterviewRules.checkChoice(content, openQuestion.getOptions());
        }

        if (pass && last) {
            // No model call is needed: the Drill ends here.
            append(session, seq, Kind.PASS, open, content, null, null, null);
            return new Turn(finish(session), token, null, null, false, open, seq, true, null, null, null, null, false, null);
        }
        List<InterviewMessage> conversation = new ArrayList<>(state.conversation());
        conversation.add(InterviewMessage.answer(content));
        session.beginTurn(token, now());
        // A picked option is always an answer: the candidate cannot say more on a multiple-choice question.
        boolean choice = openQuestion.getOptions() != null && !openQuestion.getOptions().isEmpty();
        // The server judges what it can itself (a pick against the stored correct option, a message written at the
        // grader); the model's label only decides the rest. The audit (2026-11-26) talked the model into "strong".
        String judgement = pass ? null : InterviewRules.serverJudgement(content, openQuestion.getOptions(), openQuestion.getCorrectOption());
        return new Turn(null, token, drill(session, List.of(), openQuestion.getDifficulty()), conversation, state.mayRepeat() && !choice, open, seq, last,
                openQuestion.getDepth(), openQuestion.getDifficulty(), openQuestion.getOptions(), state.openQuestionText(),
                state.repeatWouldBeLast(), judgement);
    }

    private void releaseTurn(UUID sessionId, UUID token) {
        sessions.findForUpdate(sessionId).filter(s -> s.ownsTurn(token)).ifPresent(InterviewSessionEntity::endTurn);
    }

    private SessionView commitTurn(UUID userId, UUID sessionId, Turn turn, Reply reply, String content, boolean pass) {
        var session = owned(userId, sessions.findForUpdate(sessionId));
        // The Drill must still be the one the model answered about (not closed, not changed by anyone else).
        if (session.getStatus() != Status.ACTIVE || !session.ownsTurn(turn.token()) || replay(session).nextSeq() != turn.seq()) {
            throw new InvalidInterviewException(CHANGED);
        }
        session.endTurn();
        if (reply.action() == Action.REPEAT) {
            // Not an answer: kept in the ledger, but it does not count. Same question, same depth and options; only a
            // request for clarification gets it reworded, otherwise the words the candidate saw last are kept exactly.
            String question = reply.reason() == InterviewerAgent.Reason.CLARIFICATION ? reply.question() : turn.shownQuestion();
            String note = turn.lastRepeat() ? InterviewerAgent.withLastTry(reply.note()) : reply.note();
            append(session, turn.seq(), Kind.NOT_COUNTED, turn.open(), content, null, null, null);
            transcript.save(new TranscriptEntryEntity(session.getId(), turn.seq() + 1, Kind.REPEAT, turn.open(), question,
                    turn.openDepth(), turn.openDifficulty(), turn.openOptions(), note, now()));
            return view(session);
        }
        append(session, turn.seq(), pass ? Kind.PASS : Kind.ANSWER, turn.open(), content, null, null, null);
        if (turn.last()) {
            return finish(session);
        }
        appendQuestion(session, turn.seq() + 1, turn.open() + 1, reply);
        return view(session);
    }

    /** A new question; a choice question keeps the correct option server-side, for the server's own judgement. */
    private void appendQuestion(InterviewSessionEntity session, int seq, int questionNumber, Reply reply) {
        transcript.save(new TranscriptEntryEntity(session.getId(), seq, Kind.QUESTION, questionNumber, reply.question(), reply.depth(),
                reply.difficulty(), reply.options(), null, reply.correct(), now()));
    }

    /** "Previous question": reopens the last answered question. Appends a BACK entry. */
    @Transactional
    public SessionView back(UUID userId, UUID sessionId) {
        var session = active(userId, sessionId);
        if (session.turnInFlight(now(), InterviewRules.TURN_TIMEOUT)) {
            throw new TurnInProgressException();
        }
        Transcript state = replay(session);
        if (state.answered() == 0) {
            throw new InvalidInterviewException("There is no previous question yet.");
        }
        if (!state.hasSpareTurn()) {
            throw new InvalidInterviewException(
                    "You cannot go back any more in this Drill. Answer the question or press Pass.");
        }
        append(session, state.nextSeq(), Kind.BACK, state.answered(), "", null, null, null);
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

    /** Account deletion (TDR-002): removes the user's Drills; the transcript and the result go with them (cascade). */
    @EventListener
    public void deleteDrillsOf(AccountDeletedEvent deleted) {
        sessions.deleteByOwnerId(deleted.userId().toString());
        waiting.deleteByOwnerId(deleted.userId()); // the foreign key also cascades when the account row goes
    }

    /** Leaves the Drill: it is not restored on reload any more. A model answer still on its way is discarded. */
    @Transactional
    public void close(UUID userId, UUID sessionId) {
        var session = owned(userId, sessions.findForUpdate(sessionId));
        session.close(now());
        session.endTurn();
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

    private static Drill drill(InterviewSessionEntity s, List<String> scenarios, String lastDifficulty) {
        return new Drill(s.getTechnology(), s.getGoalRole(), s.getQuestionCount(), scenarios, lastDifficulty);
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
            String difficulty, List<String> options) {
        transcript.save(new TranscriptEntryEntity(session.getId(), seq, kind, questionNumber, content, depth, difficulty, options,
                now()));
    }

    private SessionView view(InterviewSessionEntity session) {
        Transcript state = replay(session);
        boolean finished = session.getStatus() == Status.FINISHED;
        return new SessionView(session.getId(), session.getTechnology(), session.getGoalRole(), session.getGoalLevel(),
                session.getQuestionCount(), SessionView.Status.valueOf(session.getStatus().name()),
                finished ? session.getQuestionCount() + 1 : state.answered() + 1,
                state.answered(), state.shown(), state.draft(), session.getCreatedAt());
    }

    private OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }
}
