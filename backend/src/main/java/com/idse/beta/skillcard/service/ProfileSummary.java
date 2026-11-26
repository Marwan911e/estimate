package com.idse.beta.skillcard.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.idse.beta.account.service.Goal;
import com.idse.beta.skillcard.service.SkillCardService.RoleCard;
import com.idse.beta.skillcard.service.SkillCardService.Skill;

/**
 * A short profile computed from the levels only, so every line can be explained:
 * <ul>
 * <li>role: the role whose assessed technologies have the highest average level (ties: more assessed technologies,
 * then the order of {@link Goal#ROLES}). Null with fewer than {@value #MIN_ASSESSED} assessed technologies.</li>
 * <li>strongest: the top 3 technologies by level (ties: more Drills, then name).</li>
 * <li>canHelpWith: technologies at Mid-level or above.</li>
 * <li>prepareNext: up to 3 technologies of the suggested role: the lowest assessed below Mid-level first, then the
 * role's key technologies not assessed yet. Never one already listed as strongest.</li>
 * </ul>
 */
public record ProfileSummary(String role, String archetype, List<String> strongest, List<String> canHelpWith,
        List<String> prepareNext, String summary) {

    static final int MIN_ASSESSED = 2;
    private static final int TOP = 3;
    private static final int HELP_FROM = Goal.rank("Mid-level");
    private static final Map<String, String> ARCHETYPE = Map.of("Frontend", "Frontend developer", "Backend", "Backend developer",
            "DevOps", "DevOps engineer", "Product Manager", "Product manager");
    private static final Map<String, String> WORK = Map.of("Frontend", "frontend work", "Backend", "backend work",
            "DevOps", "DevOps work", "Product Manager", "product work");

    private static final Comparator<Skill> BEST_FIRST = Comparator.comparingInt((Skill s) -> Goal.rank(s.level())).reversed()
            .thenComparing(Comparator.comparingInt(Skill::drills).reversed())
            .thenComparing(Skill::technology);

    public static ProfileSummary of(List<RoleCard> roles) {
        // A technology can only sit on one role's card, but dedupe by name to be safe.
        Map<String, Skill> assessed = new LinkedHashMap<>();
        roles.forEach(r -> r.skills().stream().filter(s -> s.level() != null).forEach(s -> assessed.putIfAbsent(s.technology(), s)));
        if (assessed.size() < MIN_ASSESSED) {
            return new ProfileSummary(null, "Not enough data yet", List.of(), List.of(), List.of(),
                    "Not enough data yet. Take Drills in at least two technologies to see a profile.");
        }

        RoleCard best = null;
        double bestAverage = -1;
        int bestCount = 0;
        for (RoleCard r : roles) {
            List<Skill> levels = r.skills().stream().filter(s -> s.level() != null).toList();
            if (levels.isEmpty() || !Goal.ROLES.contains(r.role())) { // AI tools is a card, not a role
                continue;
            }
            double average = levels.stream().mapToInt(s -> Goal.rank(s.level())).average().orElse(-1);
            if (average > bestAverage || (average == bestAverage && levels.size() > bestCount)) {
                best = r;
                bestAverage = average;
                bestCount = levels.size();
            }
        }

        List<String> strongest = assessed.values().stream().sorted(BEST_FIRST).limit(TOP).map(Skill::technology).toList();
        List<String> canHelp = assessed.values().stream().filter(s -> Goal.rank(s.level()) >= HELP_FROM).sorted(BEST_FIRST)
                .map(Skill::technology).toList();

        if (best == null) { // only AI tools assessed: no role to suggest yet
            return new ProfileSummary(null, "Not enough data yet", strongest, canHelp, List.of(),
                    "Take a Drill in a role's technologies to see a suggested role.");
        }

        List<String> prepare = new ArrayList<>();
        best.skills().stream()
                .filter(s -> s.level() != null && Goal.rank(s.level()) < HELP_FROM && !strongest.contains(s.technology()))
                .sorted(BEST_FIRST.reversed())
                .forEach(s -> prepare.add(s.technology()));
        best.skills().stream().filter(s -> s.level() == null).forEach(s -> prepare.add(s.technology()));
        List<String> prepareNext = prepare.stream().limit(TOP).toList();

        List<Skill> roleTop = best.skills().stream().filter(s -> s.level() != null).sorted(BEST_FIRST).limit(2).toList();
        String summary = "Strongest in " + WORK.getOrDefault(best.role(), best.role() + " work") + " (" + withLevels(roleTop) + ")"
                + (prepareNext.isEmpty() ? "." : "; prepare " + and(prepareNext.stream().limit(2).toList()) + " next.");
        return new ProfileSummary(best.role(), ARCHETYPE.getOrDefault(best.role(), best.role()), strongest, canHelp, prepareNext, summary);
    }

    /** "Java, Spring Boot at Mid-level" or "Java at Senior, Spring Boot at Mid-level". */
    private static String withLevels(List<Skill> skills) {
        if (skills.size() == 2 && skills.get(0).level().equals(skills.get(1).level())) {
            return skills.get(0).technology() + ", " + skills.get(1).technology() + " at " + skills.get(0).level();
        }
        return String.join(", ", skills.stream().map(s -> s.technology() + " at " + s.level()).toList());
    }

    private static String and(List<String> items) {
        return items.size() < 2 ? String.join("", items) : String.join(", ", items.subList(0, items.size() - 1)) + " and " + items.getLast();
    }
}
