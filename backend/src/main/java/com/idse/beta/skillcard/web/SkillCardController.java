package com.idse.beta.skillcard.web;

import java.time.Clock;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.idse.beta.config.AuthenticatedUser;
import com.idse.beta.config.ModelCallLimiter;
import com.idse.beta.config.RateLimitExceededException;
import com.idse.beta.skillcard.service.ShareService;
import com.idse.beta.skillcard.service.ShareService.SharedCard;
import com.idse.beta.skillcard.service.SkillCardService;
import com.idse.beta.skillcard.service.SkillCardService.SkillCard;

import jakarta.servlet.http.HttpServletRequest;

/** HTTP entry point of the Skill Card and its public link. */
@RestController
public class SkillCardController {

    /** Views of public cards per IP address and minute. Behind a proxy all viewers share the proxy's address. */
    static final int SHARED_VIEWS_PER_MINUTE = 60;

    private final SkillCardService skillCards;
    private final ShareService shares;
    private final ModelCallLimiter sharedViews;

    public SkillCardController(SkillCardService skillCards, ShareService shares, Clock clock) {
        this.skillCards = skillCards;
        this.shares = shares;
        this.sharedViews = new ModelCallLimiter(clock, SHARED_VIEWS_PER_MINUTE);
    }

    @GetMapping("/api/skill-card")
    public SkillCard card(@AuthenticationPrincipal AuthenticatedUser user) {
        return skillCards.card(user.id());
    }

    /** {@code {"token": "..."}}, or {@code {"token": null}} when sharing is off. */
    @GetMapping("/api/skill-card/share")
    public Map<String, String> share(@AuthenticationPrincipal AuthenticatedUser user) {
        Map<String, String> body = new HashMap<>();
        body.put("token", shares.token(user.id()).orElse(null));
        return body;
    }

    @PostMapping("/api/skill-card/share")
    public Map<String, String> enable(@AuthenticationPrincipal AuthenticatedUser user) {
        return Map.of("token", shares.enable(user.id()));
    }

    @DeleteMapping("/api/skill-card/share")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void disable(@AuthenticationPrincipal AuthenticatedUser user) {
        shares.disable(user.id());
    }

    /** Public, no login: 404 for an unknown or revoked token. */
    @GetMapping("/api/shared/skill-card/{token}")
    public ResponseEntity<SharedCard> shared(@PathVariable String token, HttpServletRequest request) {
        sharedViews.checkKey(request.getRemoteAddr());
        return ResponseEntity.of(token.length() > 43 ? Optional.empty() : shares.shared(token));
    }

    @ExceptionHandler(RateLimitExceededException.class)
    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    public Map<String, String> tooFast(RateLimitExceededException e) {
        return Map.of("error", e.getMessage());
    }
}
