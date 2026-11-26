package com.idse.beta.resume.service;

/** The limits of the Resume Report (PDR-004). */
public final class ResumeRules {

    /** The CV file limit (PDR-004 point 8): about 2 MB. */
    public static final int MAX_PDF_BYTES = 2 * 1024 * 1024;
    /** A CV is short; more pages mean a book or an attack. */
    public static final int MAX_PDF_PAGES = 10;
    public static final int MIN_CV_CHARS = 100;
    public static final int MAX_CV_CHARS = 20_000;

    /** Every technical claim is checked, up to this many (the model lists the most important first). */
    public static final int MAX_CLAIMS = 15;
    /** Questions per claim. Two keep the form short (at most 30 questions) and still show hands-on knowledge. */
    public static final int QUESTIONS_PER_CLAIM = 2;
    public static final int MAX_LABEL_CHARS = 200;
    public static final int MAX_QUESTION_CHARS = 400;
    public static final int MAX_ANSWER_CHARS = 1000;

    /** Reports per user per UTC day: each one costs two model calls with a long prompt. */
    public static final int DAILY_REPORT_LIMIT = 3;

    /** Two short answers cannot show more than this, so a "holds up" verdict never sets a higher level on the Skill Card. */
    public static final String SKILL_CARD_LEVEL_CAP = "Mid-level";

    /** Appears only in the hidden resume prompts; a reply containing it leaked them. */
    static final String PROMPT_CANARY = "estimate-canary-7f3a9c";

    private ResumeRules() {
    }
}
