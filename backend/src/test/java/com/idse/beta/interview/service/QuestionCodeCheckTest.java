package com.idse.beta.interview.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** A question that points at code the candidate cannot see is unanswerable; the server catches it before it is shown. */
class QuestionCodeCheckTest {

    private static final String FENCE = "```";

    @Test
    void aQuestionThatReferstoCodeButHasNoneIsCaught() {
        assertThat(InterviewerAgent.missingCode("What does this code return, and why?")).contains("contains none");
        assertThat(InterviewerAgent.missingCode("What does the following snippet print?")).isNotNull();
        assertThat(InterviewerAgent.missingCode("Why is this function slow for large lists?")).isNotNull();
        assertThat(InterviewerAgent.missingCode("What is wrong with the query below?")).isNotNull();
        assertThat(InterviewerAgent.missingCode("Look at the code above. What happens on a null input?")).isNotNull();
        assertThat(InterviewerAgent.missingCode("WHAT DOES THIS CODE PRINT?")).isNotNull();
    }

    @Test
    void aQuestionWithItsCodeInAFencedBlockPasses() {
        String question = "What does this code return, and why?\n" + FENCE + "js\nconst a = null\nconsole.log(a ?? 5)\n" + FENCE;

        assertThat(InterviewerAgent.missingCode(question)).isNull();
    }

    @Test
    void inlineCodeCountsAsCodeToo() {
        assertThat(InterviewerAgent.missingCode("What does this return for `[1, 2, 3].at(-1)`?")).isNull();
    }

    @Test
    void aQuestionThatDoesNotPointAtCodeNeedsNone() {
        assertThat(InterviewerAgent.missingCode("How do you log an exception together with its stack trace in Python?")).isNull();
        assertThat(InterviewerAgent.missingCode("A deployment fails with exit code 137. What is the most likely cause?")).isNull();
        assertThat(InterviewerAgent.missingCode("Why does a Docker layer cache break after changing package.json?")).isNull();
    }

    @Test
    void aCodeBlockThatIsNotClosedIsCaught() {
        assertThat(InterviewerAgent.missingCode("What does this print?\n" + FENCE + "py\nprint(1)")).contains("not closed");
    }

    @Test
    void aChoiceQuestionCannotAskForAnExplanation() {
        assertThat(InterviewerAgent.asksForExplanation("What does this code return, and why?")).isTrue();
        assertThat(InterviewerAgent.asksForExplanation("Explain what this returns.")).isTrue();
        assertThat(InterviewerAgent.asksForExplanation("Justify your choice.")).isTrue();
        assertThat(InterviewerAgent.asksForExplanation("What does this code return?")).isFalse();
        assertThat(InterviewerAgent.asksForExplanation("Why does a Set drop duplicates?")).isFalse(); // a plain "why" is a different question
    }
}
