package com.idse.beta.resume.service;

import java.util.List;

/** Plain records passed between the resume agent, the evaluator and the service. */
final class ClaimData {

    private ClaimData() {
    }

    /** A claim the model found, with its questions. {@code technology} is a catalog name, another technology name, or null. */
    record ExtractedClaim(String technology, String label, String claimedLevel, List<String> questions) {
    }

    /** A question and the candidate's answer ("" = skipped). */
    record AnsweredQuestion(int number, String question, String answer) {
        boolean answered() {
            return !answer.isBlank();
        }
    }

    /** A claim with the answers, as the evaluator receives it. */
    record AnsweredClaim(int number, String technology, String label, String claimedLevel, List<AnsweredQuestion> questions) {
    }

    /** The evaluator's verdict for one claim. */
    record ClaimVerdict(int claim, String verdict, String assessedLevel, String feedback, List<Integer> cites) {
    }
}
