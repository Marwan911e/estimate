package com.idse.beta.assessment.repository;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

/** One message of the append-only transcript (no setters; immutability is story S5). */
@Entity
public class TranscriptLog {

    /** Auto-increment (not UUID) so that ordering by id is insertion order. */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id")
    private AssessmentSession session;

    @Column(nullable = false)
    private String role;

    @Column(nullable = false, length = 10000)
    private String content;

    protected TranscriptLog() {
    }

    public TranscriptLog(AssessmentSession session, String role, String content) {
        this.session = session;
        this.role = role;
        this.content = content;
    }

    public Long getId() { return id; }
    public AssessmentSession getSession() { return session; }
    public String getRole() { return role; }
    public String getContent() { return content; }
}
