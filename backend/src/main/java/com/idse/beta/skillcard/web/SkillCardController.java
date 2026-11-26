package com.idse.beta.skillcard.web;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.idse.beta.config.AuthenticatedUser;
import com.idse.beta.skillcard.service.SkillCardService;
import com.idse.beta.skillcard.service.SkillCardService.SkillCard;

/** HTTP entry point of the Skill Card. */
@RestController
public class SkillCardController {

    private final SkillCardService skillCards;

    public SkillCardController(SkillCardService skillCards) {
        this.skillCards = skillCards;
    }

    @GetMapping("/api/skill-card")
    public SkillCard card(@AuthenticationPrincipal AuthenticatedUser user) {
        return skillCards.card(user.id());
    }
}
