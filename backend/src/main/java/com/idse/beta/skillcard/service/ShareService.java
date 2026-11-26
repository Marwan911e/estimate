package com.idse.beta.skillcard.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.idse.beta.account.service.AccountService;
import com.idse.beta.evaluation.service.EvaluationResult;
import com.idse.beta.evaluation.service.EvaluationService;
import com.idse.beta.skillcard.repository.ShareEntity;
import com.idse.beta.skillcard.repository.ShareRepository;
import com.idse.beta.skillcard.service.SkillCardService.Skill;

/**
 * Share Skill Card: a public link with a random 128-bit token. Anyone with the link sees the levels and nothing
 * else: no user id, Goal, account details or transcripts. Turning sharing off deletes the token, so the old link
 * answers 404 and turning it on again makes a new one. Deleting the account deletes the row (ON DELETE CASCADE).
 */
@Service
public class ShareService {

    /** One assessed technology. {@code source}: DRILL or RESUME (a CV claim that held up). */
    public record SharedSkill(String technology, String level, String confidence, int drills, OffsetDateTime lastAssessed,
            String source, String strength, String gap) {
    }

    /** One role: {@code chart} holds the role's key technologies too (level null = not assessed) for the chart's axes. */
    public record SharedRole(String role, List<SharedSkill> skills, List<ChartAxis> chart) {
    }

    public record ChartAxis(String technology, String level) {
    }

    /** Only roles with at least one assessed technology. */
    public record SharedCard(String name, OffsetDateTime generatedAt, ProfileSummary profile, List<SharedRole> roles) {
    }

    private static final SecureRandom RANDOM = new SecureRandom();

    private final ShareRepository shares;
    private final SkillCardService skillCards;
    private final AccountService accounts;
    private final EvaluationService evaluations;
    private final Clock clock;

    ShareService(ShareRepository shares, SkillCardService skillCards, AccountService accounts, EvaluationService evaluations,
            Clock clock) {
        this.shares = shares;
        this.skillCards = skillCards;
        this.accounts = accounts;
        this.evaluations = evaluations;
        this.clock = clock;
    }

    /** The user's share token, if sharing is on. */
    @Transactional(readOnly = true)
    public Optional<String> token(UUID userId) {
        return shares.findById(userId).map(ShareEntity::getToken);
    }

    /** Turns sharing on. Keeps the current token if it is already on. */
    @Transactional
    public String enable(UUID userId) {
        return token(userId).orElseGet(() -> shares.save(new ShareEntity(userId, newToken(), OffsetDateTime.now(clock))).getToken());
    }

    /** Turns sharing off: the link stops working at once. */
    @Transactional
    public void disable(UUID userId) {
        shares.deleteById(userId);
    }

    /** The shared card, or empty for an unknown or revoked token. */
    @Transactional(readOnly = true)
    public Optional<SharedCard> shared(String token) {
        return shares.findByToken(token).map(share -> card(share.getOwnerId()));
    }

    private SharedCard card(UUID userId) {
        var card = skillCards.card(userId);
        List<SharedRole> roles = card.roles().stream()
                .filter(r -> r.skills().stream().anyMatch(s -> s.level() != null))
                .map(r -> new SharedRole(r.role(),
                        r.skills().stream().filter(s -> s.level() != null).map(s -> shared(userId, s)).toList(),
                        r.skills().stream().map(s -> new ChartAxis(s.technology(), s.level())).toList()))
                .toList();
        return new SharedCard(accounts.account(userId).username(), OffsetDateTime.now(clock), card.profile(), roles);
    }

    /** The latest Drill's first strength and gap: one short line each, never the transcript. */
    private SharedSkill shared(UUID userId, Skill s) {
        EvaluationResult result = s.lastSessionId() == null ? null
                : evaluations.find(userId, s.lastSessionId()).map(v -> v.result()).orElse(null);
        String strength = result == null || result.strengths() == null || result.strengths().isEmpty() ? null : result.strengths().get(0).text();
        String gap = result == null || result.gaps() == null || result.gaps().isEmpty() ? null : result.gaps().get(0).text();
        return new SharedSkill(s.technology(), s.level(), s.confidence(), s.drills(), s.lastDrill(), s.source().name(), strength, gap);
    }

    static String newToken() {
        byte[] bytes = new byte[16];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
