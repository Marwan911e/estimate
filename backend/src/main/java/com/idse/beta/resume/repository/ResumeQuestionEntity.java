package com.idse.beta.resume.repository;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** One question about a claim and the user's answer (null = skipped). */
@Entity
@Table(name = "resume_question")
public class ResumeQuestionEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "claim_id")
    private ResumeClaimEntity claim;

    private int seq;

    @Column(name = "question_text", nullable = false, length = 400)
    private String questionText;

    @Column(length = 2000)
    private String answer;

    protected ResumeQuestionEntity() {
        // for JPA
    }

    ResumeQuestionEntity(ResumeClaimEntity claim, int seq, String questionText) {
        this.id = UUID.randomUUID();
        this.claim = claim;
        this.seq = seq;
        this.questionText = questionText;
    }

    public void answer(String answer) {
        this.answer = answer;
    }

    public UUID getId() {
        return id;
    }

    public int getSeq() {
        return seq;
    }

    public String getQuestionText() {
        return questionText;
    }

    public String getAnswer() {
        return answer;
    }
}
