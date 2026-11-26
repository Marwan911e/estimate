package com.idse.beta.resume.repository;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/** A technical claim found in the CV, the questions asked about it and, after evaluation, its verdict. */
@Entity
@Table(name = "resume_claim")
public class ResumeClaimEntity {

    public enum Verdict {
        HOLDS_UP,
        /** Only in reports evaluated before 2026-11-26; shown to the user as one of the other two. */
        PARTLY,
        NOT_SHOWN
    }

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id")
    private ResumeReportEntity report;

    private int seq;

    @Column(length = 40)
    private String technology;

    @Column(nullable = false, length = 200)
    private String label;

    @Column(name = "claimed_level", length = 20)
    private String claimedLevel;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Verdict verdict;

    @Column(name = "assessed_level", length = 20)
    private String assessedLevel;

    @Column(length = 600)
    private String feedback;

    @Column(length = 60)
    private String cited;

    @OneToMany(mappedBy = "claim", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("seq")
    private List<ResumeQuestionEntity> questions = new ArrayList<>();

    protected ResumeClaimEntity() {
        // for JPA
    }

    public ResumeClaimEntity(ResumeReportEntity report, int seq, String technology, String label, String claimedLevel) {
        this.id = UUID.randomUUID();
        this.report = report;
        this.seq = seq;
        this.technology = technology;
        this.label = label;
        this.claimedLevel = claimedLevel;
    }

    public void addQuestion(String text) {
        questions.add(new ResumeQuestionEntity(this, questions.size() + 1, text));
    }

    public void verdict(Verdict verdict, String assessedLevel, String feedback, List<Integer> cited) {
        this.verdict = verdict;
        this.assessedLevel = assessedLevel;
        this.feedback = feedback;
        this.cited = cited.stream().map(String::valueOf).collect(java.util.stream.Collectors.joining(","));
    }

    public UUID getId() {
        return id;
    }

    public int getSeq() {
        return seq;
    }

    public String getTechnology() {
        return technology;
    }

    public String getLabel() {
        return label;
    }

    public String getClaimedLevel() {
        return claimedLevel;
    }

    public Verdict getVerdict() {
        return verdict;
    }

    public String getAssessedLevel() {
        return assessedLevel;
    }

    public String getFeedback() {
        return feedback;
    }

    public String getCited() {
        return cited;
    }

    public List<ResumeQuestionEntity> getQuestions() {
        return questions;
    }
}
