package com.idse.beta.skillcard.service;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.idse.beta.account.service.AccountService;
import com.idse.beta.account.service.Goal;
import com.idse.beta.evaluation.service.DrillResult;
import com.idse.beta.evaluation.service.EvaluationService;
import com.idse.beta.interview.service.TopicCatalog;
import com.idse.beta.resume.service.ResumeService;
import com.idse.beta.resume.service.ResumeService.VerifiedSkill;

/**
 * The Skill Card (PDR-003): the Goal as an outline and the levels reached so far, plus a suggested
 * next Drill. Built only from other features' public services; it stores nothing itself.
 */
@Service
public class SkillCardService {

    public enum Status {
        NOT_ASSESSED,
        BELOW_GOAL,
        AT_GOAL
    }

    /** Where a level comes from: a Drill, or a claim of the CV that held up in the Resume Report. */
    public enum Source {
        NONE,
        DRILL,
        RESUME
    }

    /**
     * One technology on the card. {@code level} and {@code confidence} are null until assessed. A Drill
     * always beats a Resume Report for the same technology.
     */
    public record Skill(String technology, boolean inGoalRole, String level, String goalLevel, String confidence,
            int drills, OffsetDateTime lastDrill, UUID lastSessionId, Status status, Source source) {
    }

    /**
     * One role's card: its featured technologies, then any other technology of that role the user was assessed in,
     * then custom technologies drilled under that role.
     */
    public record RoleCard(String role, List<Skill> skills) {
    }

    /**
     * @param goal       null until the user sets one
     * @param skills     the Goal role's technologies first, then other drilled ones
     * @param suggestion the suggested next Drill, or null. A suggestion only: the user may pick any technology.
     * @param roles      one card per entry of {@link #CARDS}, in that order
     * @param profile    a short profile computed from the levels (see {@link ProfileSummary})
     */
    public record SkillCard(Goal goal, List<Skill> skills, String suggestion, List<RoleCard> roles, ProfileSummary profile) {
    }

    /** AI tools are used in every role, so they get their own card after the Goal roles. */
    static final String AI_TOOLS = "AI tools";
    /** The cards shown, in order: one per Goal role, then AI tools. */
    public static final List<String> CARDS = java.util.stream.Stream.concat(Goal.ROLES.stream(), java.util.stream.Stream.of(AI_TOOLS)).toList();

    private final AccountService accounts;
    private final EvaluationService evaluations;
    private final ResumeService resumes;

    SkillCardService(AccountService accounts, EvaluationService evaluations, ResumeService resumes) {
        this.accounts = accounts;
        this.evaluations = evaluations;
        this.resumes = resumes;
    }

    public SkillCard card(UUID userId) {
        Goal goal = accounts.goal(userId).orElse(null);
        if (goal == null) {
            return new SkillCard(null, List.of(), null, List.of(), ProfileSummary.of(List.of()));
        }
        // Newest first, so the first result per technology is the current level.
        Map<String, List<DrillResult>> byTechnology = new LinkedHashMap<>();
        for (DrillResult r : evaluations.results(userId)) {
            // Catalog name, so a Drill typed as "claude code" before it was in the catalog lands on the right card.
            byTechnology.computeIfAbsent(TopicCatalog.resolve(r.technology()).orElse(r.technology()), t -> new ArrayList<>()).add(r);
        }

        Map<String, VerifiedSkill> verified = new LinkedHashMap<>();
        resumes.verifiedSkills(userId).forEach(v -> verified.put(v.technology(), v));

        List<RoleCard> roles = roleCards(goal, byTechnology, verified);

        List<Skill> skills = new ArrayList<>();
        List<String> roleTechnologies = TopicCatalog.byArea().getOrDefault(goal.role(), List.of()).stream()
                .filter(TopicCatalog.Topic::featured)
                .map(TopicCatalog.Topic::name)
                .toList();
        for (String technology : roleTechnologies) {
            skills.add(skill(technology, true, goal.level(), byTechnology.remove(technology), verified.remove(technology)));
        }
        byTechnology.forEach((technology, results) -> skills.add(skill(technology, false, goal.level(), results, verified.remove(technology))));
        // Technologies that only the CV check covered (never drilled), after the drilled ones.
        verified.forEach((technology, v) -> skills.add(skill(technology, false, goal.level(), null, v)));

        return new SkillCard(goal, skills, suggest(skills), roles, ProfileSummary.of(roles));
    }

    /** Built before {@link #card} consumes the maps; reads them only. */
    private static List<RoleCard> roleCards(Goal goal, Map<String, List<DrillResult>> byTechnology, Map<String, VerifiedSkill> verified) {
        Map<String, List<TopicCatalog.Topic>> areas = TopicCatalog.byArea();
        List<RoleCard> roles = new ArrayList<>();
        for (String role : CARDS) {
            List<Skill> skills = new ArrayList<>();
            for (TopicCatalog.Topic topic : areas.getOrDefault(role, List.of())) {
                String t = topic.name();
                boolean assessed = byTechnology.containsKey(t) || verified.containsKey(t);
                if (topic.featured() || assessed) {
                    skills.add(skill(t, role.equals(goal.role()), goal.level(), byTechnology.get(t), verified.get(t)));
                }
            }
            // Custom technologies (not in the catalog) go on the card of the role their latest Drill was taken under.
            byTechnology.forEach((t, results) -> {
                if (TopicCatalog.resolve(t).isEmpty() && role.equals(results.get(0).goalRole())) {
                    skills.add(skill(t, role.equals(goal.role()), goal.level(), results, null));
                }
            });
            roles.add(new RoleCard(role, skills));
        }
        return roles;
    }

    private static Skill skill(String technology, boolean inRole, String goalLevel, List<DrillResult> results, VerifiedSkill fromResume) {
        if (results == null || results.isEmpty()) {
            if (fromResume == null) {
                return new Skill(technology, inRole, null, goalLevel, null, 0, null, null, Status.NOT_ASSESSED, Source.NONE);
            }
            Status status = Goal.rank(fromResume.level()) >= Goal.rank(goalLevel) ? Status.AT_GOAL : Status.BELOW_GOAL;
            return new Skill(technology, inRole, fromResume.level(), goalLevel, fromResume.confidence(), 0, fromResume.when(), null, status,
                    Source.RESUME);
        }
        DrillResult latest = results.get(0);
        Status status = Goal.rank(latest.level()) >= Goal.rank(goalLevel) ? Status.AT_GOAL : Status.BELOW_GOAL;
        return new Skill(technology, inRole, latest.level(), goalLevel, latest.confidence(), results.size(),
                latest.completedAt(), latest.sessionId(), status, Source.DRILL);
    }

    /** First not-yet-drilled technology of the role; otherwise the one furthest below the Goal. */
    private static String suggest(List<Skill> skills) {
        return skills.stream()
                .filter(s -> s.inGoalRole() && s.status() == Status.NOT_ASSESSED)
                .map(Skill::technology)
                .findFirst()
                .orElseGet(() -> skills.stream()
                        .filter(s -> s.inGoalRole() && s.status() == Status.BELOW_GOAL)
                        .min((a, b) -> Integer.compare(Goal.rank(a.level()), Goal.rank(b.level())))
                        .map(Skill::technology)
                        .orElse(null));
    }
}
