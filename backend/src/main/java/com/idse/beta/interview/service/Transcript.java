package com.idse.beta.interview.service;

import java.util.ArrayList;
import java.util.List;

import com.idse.beta.interview.repository.TranscriptEntryEntity;
import com.idse.beta.interview.repository.TranscriptEntryEntity.Kind;
import com.idse.beta.interview.service.SessionView.Role;
import com.idse.beta.interview.service.SessionView.ShownMessage;

/**
 * Replays the append-only ledger of a Drill into its current state: the questions and counted
 * answers (what the interviewer and the evaluator get) and the chat as the candidate sees it.
 */
final class Transcript {

    /** Questions and counted answers, alternating, ending with the open question. */
    private final List<TranscriptEntryEntity> effective = new ArrayList<>();
    private List<ShownMessage> shown = new ArrayList<>();
    private String draft = "";
    private int nextSeq = 1;
    private int spareTurnsUsed;
    private int spareTurns;
    private int repeatsOnOpenQuestion;
    /** Seqs of answers that counted only because no repeat was left after at least one REPEAT on their question. */
    private final java.util.Set<Integer> forced = new java.util.HashSet<>();

    /** @param spareTurns repeats and "Previous question" allowed in this Drill (turn budget minus questions) */
    static Transcript replay(List<TranscriptEntryEntity> entries, int spareTurns) {
        Transcript transcript = new Transcript();
        transcript.spareTurns = spareTurns;
        entries.forEach(transcript::apply);
        return transcript;
    }

    private void apply(TranscriptEntryEntity entry) {
        nextSeq = entry.getSeq() + 1;
        if (entry.getKind() == Kind.REPEAT || entry.getKind() == Kind.BACK) {
            spareTurnsUsed++;
        }
        if (entry.getKind() != Kind.BACK) {
            draft = "";
        }
        switch (entry.getKind()) {
            case QUESTION -> {
                repeatsOnOpenQuestion = 0;
                effective.add(entry);
                shown.add(shown(entry, true));
            }
            case ANSWER, PASS -> {
                if (entry.getKind() == Kind.ANSWER && repeatsOnOpenQuestion > 0 && !mayRepeat()) {
                    forced.add(entry.getSeq());
                }
                effective.add(entry);
                shown.add(shown(entry, true));
            }
            case NOT_COUNTED -> shown.add(shown(entry, false));
            case REPEAT -> {
                repeatsOnOpenQuestion++;
                shown.add(shown(entry, true));
            }
            case BACK -> goBack();
        }
    }

    /** Withdraws the last answer and the question asked after it; the chat shows the state then. */
    private void goBack() {
        if (answered() == 0) {
            return;
        }
        effective.remove(effective.size() - 1); // the open question
        TranscriptEntryEntity answer = effective.remove(effective.size() - 1);
        draft = isPass(answer) ? "" : answer.getContent();
        shown = new ArrayList<>();
        effective.forEach(e -> shown.add(shown(e, true)));
    }

    private ShownMessage shown(TranscriptEntryEntity e, boolean counted) {
        boolean interviewer = e.getKind() == Kind.QUESTION || e.getKind() == Kind.REPEAT;
        return new ShownMessage(interviewer ? Role.INTERVIEWER : Role.CANDIDATE, e.getQuestionNumber(), e.getContent(),
                e.getDepth(), e.getDifficulty(), counted, isPass(e), e.getOptions(), e.getNote(), forced.contains(e.getSeq()));
    }

    private static boolean isPass(TranscriptEntryEntity entry) {
        return entry.getKind() == Kind.PASS;
    }

    int answered() {
        return (int) effective.stream().filter(e -> e.getKind() == Kind.ANSWER || e.getKind() == Kind.PASS).count();
    }

    boolean hasSpareTurn() {
        return spareTurnsUsed < spareTurns;
    }

    /** May the interviewer ask the open question again? Needs a spare turn and fewer than the per-question maximum. */
    boolean mayRepeat() {
        return hasSpareTurn() && repeatsOnOpenQuestion < InterviewRules.MAX_REPEATS_PER_QUESTION;
    }

    /** Would a REPEAT now use up the last one allowed, so that the next message counts whatever it says? */
    boolean repeatWouldBeLast() {
        return spareTurnsUsed + 1 >= spareTurns || repeatsOnOpenQuestion + 1 >= InterviewRules.MAX_REPEATS_PER_QUESTION;
    }

    /** The open question in the words the candidate saw last (a reworded repeat, or the question itself). */
    String openQuestionText() {
        return shown.stream().filter(m -> m.role() == Role.INTERVIEWER).reduce((a, b) -> b).orElseThrow().content();
    }

    int nextSeq() {
        return nextSeq;
    }

    String draft() {
        return draft;
    }

    List<ShownMessage> shown() {
        return List.copyOf(shown);
    }

    /** The open question (the last effective entry when the Drill is active). */
    TranscriptEntryEntity openQuestion() {
        return effective.get(effective.size() - 1);
    }

    /** Questions and counted answers, for the interviewer agent. */
    List<InterviewMessage> conversation() {
        return effective.stream()
                .map(e -> e.getKind() == Kind.QUESTION ? InterviewMessage.question(e.getContent()) : InterviewMessage.answer(e.getContent()))
                .toList();
    }

    /** Every question with its counted answer, for the evaluator agent. */
    List<InterviewFinishedEvent.AnsweredQuestion> answeredQuestions() {
        List<InterviewFinishedEvent.AnsweredQuestion> pairs = new ArrayList<>();
        for (int i = 0; i + 1 < effective.size(); i += 2) {
            TranscriptEntryEntity q = effective.get(i);
            TranscriptEntryEntity a = effective.get(i + 1);
            pairs.add(new InterviewFinishedEvent.AnsweredQuestion(q.getQuestionNumber(), q.getContent(), q.getDepth(),
                    q.getDifficulty(), a.getContent(), isPass(a), q.getOptions()));
        }
        return pairs;
    }
}
