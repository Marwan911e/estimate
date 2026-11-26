package com.idse.beta.interview.repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.Immutable;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * One entry of the interview ledger. Entries are only ever inserted: {@link Immutable} stops
 * Hibernate from updating them, and on PostgreSQL a trigger rejects any UPDATE.
 */
@Entity
@Immutable
@Table(name = "transcript_entry")
public class TranscriptEntryEntity {

    public enum Kind {
        /** A question from the interviewer. */
        QUESTION,
        /** A counted answer the candidate typed. */
        ANSWER,
        /** A counted Pass. Its own kind, so typing "(passed)" is never mistaken for a Pass. */
        PASS,
        /** A candidate message that was not an answer. */
        NOT_COUNTED,
        /** The interviewer asking the same question again after a NOT_COUNTED message. */
        REPEAT,
        /** "Previous question": withdraws the last answer and the question after it. */
        BACK
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false)
    private UUID sessionId;

    @Column(nullable = false)
    private int seq;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Kind kind;

    @Column(name = "question_number", nullable = false)
    private int questionNumber;

    @Column(nullable = false, length = 4000)
    private String content;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    /** For questions: how detailed the answer should be (PDR-003). */
    @Column(length = 40)
    private String depth;

    /** For questions: Junior, Mid-level or Senior. */
    @Column(length = 20)
    private String difficulty;

    /** For choice questions: the options as a JSON array of strings; null for written questions. */
    @Column(name = "choice_options", length = 4000)
    private String choiceOptions;

    /** For REPEAT: the interviewer's remark on why the message did not count; null otherwise. Never graded. */
    @Column(length = 300)
    private String note;

    /**
     * For choice questions: the option the interviewer named as correct, so the server grades the pick itself (the
     * model's own judgement could be talked into "strong"). Server-only: never mapped into a view or a DTO.
     */
    @Column(name = "correct_option", length = 200)
    private String correctOption;

    private static final ObjectMapper JSON = new ObjectMapper();

    protected TranscriptEntryEntity() {
        // for JPA
    }

    public TranscriptEntryEntity(UUID sessionId, int seq, Kind kind, int questionNumber, String content, String depth,
            String difficulty, List<String> options, OffsetDateTime createdAt) {
        this(sessionId, seq, kind, questionNumber, content, depth, difficulty, options, null, null, createdAt);
    }

    public TranscriptEntryEntity(UUID sessionId, int seq, Kind kind, int questionNumber, String content, String depth,
            String difficulty, List<String> options, String note, OffsetDateTime createdAt) {
        this(sessionId, seq, kind, questionNumber, content, depth, difficulty, options, note, null, createdAt);
    }

    public TranscriptEntryEntity(UUID sessionId, int seq, Kind kind, int questionNumber, String content, String depth,
            String difficulty, List<String> options, String note, String correctOption, OffsetDateTime createdAt) {
        this.correctOption = options == null ? null : correctOption;
        this.note = note;
        this.sessionId = sessionId;
        this.seq = seq;
        this.kind = kind;
        this.questionNumber = questionNumber;
        this.content = content;
        this.depth = depth;
        this.difficulty = difficulty;
        this.createdAt = createdAt;
        try {
            this.choiceOptions = options == null ? null : JSON.writeValueAsString(options);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The correct option of a choice question, if the interviewer named one; null otherwise. Server-only. */
    public String getCorrectOption() {
        return correctOption;
    }

    /** The options of a choice question; null for a written question and for other entries. */
    public List<String> getOptions() {
        try {
            return choiceOptions == null ? null : JSON.readValue(choiceOptions, new TypeReference<List<String>>() { });
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    public String getNote() {
        return note;
    }

    public String getDepth() {
        return depth;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public int getSeq() {
        return seq;
    }

    public Kind getKind() {
        return kind;
    }

    public int getQuestionNumber() {
        return questionNumber;
    }

    public String getContent() {
        return content;
    }
}
