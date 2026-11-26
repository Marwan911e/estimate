package com.idse.beta.resume.service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.idse.beta.account.service.Goal;
import com.idse.beta.resume.service.ClaimData.AnsweredClaim;
import com.idse.beta.resume.service.ClaimData.AnsweredQuestion;
import com.idse.beta.resume.service.ClaimData.ClaimVerdict;

/**
 * Checks the evaluator's verdicts against PDR-004 and TDR-005, so a verdict the answers do not support
 * never reaches the user: one verdict per claim, allowed values only, "holds up" and "partly" cite an
 * answered question, and a claim whose questions were all skipped cannot hold up.
 */
final class VerdictValidator {

    static final List<String> VERDICTS = List.of("HOLDS_UP", "PARTLY", "NOT_SHOWN");

    private VerdictValidator() {
    }

    /** Returns the problems found; empty when the verdicts are valid. */
    static List<String> problems(List<ClaimVerdict> verdicts, List<AnsweredClaim> claims) {
        List<String> problems = new ArrayList<>();
        Map<Integer, AnsweredClaim> byNumber = claims.stream().collect(Collectors.toMap(AnsweredClaim::number, Function.identity()));
        Set<Integer> seen = new HashSet<>();

        for (ClaimVerdict v : verdicts) {
            AnsweredClaim claim = byNumber.get(v.claim());
            if (claim == null) {
                problems.add("unknown claim " + v.claim());
                continue;
            }
            if (!seen.add(v.claim())) {
                problems.add("claim " + v.claim() + " appears more than once");
                continue;
            }
            problems.addAll(check(v, claim));
        }
        for (AnsweredClaim claim : claims) {
            if (!seen.contains(claim.number())) {
                problems.add("claim " + claim.number() + " has no verdict");
            }
        }
        return problems;
    }

    private static List<String> check(ClaimVerdict v, AnsweredClaim claim) {
        String at = "claim " + v.claim() + ": ";
        List<String> problems = new ArrayList<>();
        if (v.verdict() == null || !VERDICTS.contains(v.verdict())) {
            problems.add(at + "verdict must be one of " + VERDICTS);
            return problems;
        }
        if (Goal.rank(v.assessedLevel()) < 0) {
            problems.add(at + "assessedLevel must be one of " + Goal.LEVELS);
            return problems;
        }
        Set<Integer> answered = claim.questions().stream().filter(AnsweredQuestion::answered).map(AnsweredQuestion::number)
                .collect(Collectors.toSet());
        Set<Integer> all = claim.questions().stream().map(AnsweredQuestion::number).collect(Collectors.toSet());
        List<Integer> cites = v.cites() == null ? List.of() : v.cites();

        for (Integer cite : cites) {
            if (!all.contains(cite)) {
                problems.add(at + "cites question " + cite + " which does not exist");
            } else if (!answered.contains(cite)) {
                problems.add(at + "cites question " + cite + " which was skipped");
            }
        }
        boolean notShown = "NOT_SHOWN".equals(v.verdict());
        if (answered.isEmpty() && !notShown) {
            problems.add(at + "every question was skipped, so the verdict must be NOT_SHOWN");
        }
        if (!notShown && cites.isEmpty()) {
            problems.add(at + "HOLDS_UP and PARTLY must cite at least one answered question");
        }
        if (notShown && Goal.rank(v.assessedLevel()) > Goal.rank("Junior")) {
            problems.add(at + "for NOT_SHOWN the assessedLevel is at most Junior");
        }
        if ("HOLDS_UP".equals(v.verdict()) && Goal.rank(v.assessedLevel()) < Goal.rank("Junior")) {
            problems.add(at + "a claim that holds up cannot have the level Beginner");
        }
        if (v.feedback() == null || v.feedback().isBlank() || v.feedback().length() > 600) {
            problems.add(at + "feedback must be 1 to 600 characters");
        } else if (quotesHiddenPrompt(v.feedback())) {
            problems.add(at + "the feedback must not repeat your hidden instructions");
        }
        return problems;
    }

    static boolean quotesHiddenPrompt(String text) {
        String lower = text.toLowerCase();
        return lower.contains(ResumeRules.PROMPT_CANARY) || lower.contains("you are the resume evaluator")
                || lower.contains("you extract skill claims");
    }
}
