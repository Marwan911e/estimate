package com.idse.beta.assessment.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.idse.beta.assessment.repository.AssessmentTemplate;
import com.idse.beta.assessment.repository.AssessmentTemplateRepository;
import com.idse.beta.assessment.repository.QuestionDefinition;
import com.idse.beta.assessment.repository.QuestionDefinitionRepository;

/**
 * Public contract of the assessment feature (TDR-006): the blueprint of a Drill per technology, i.e.
 * the hidden rubric for the evaluator, the turn budget and optional starting scenarios.
 * A technology without a template gets one with the default rubric and budget, so every catalog
 * technology works at once and the team refines a template by editing its row (or {@link #define}).
 */
@Service
public class AssessmentTemplateService {

    /**
     * Turn budget of a default Drill: 8 questions plus 6 spare turns for repeats and "Previous question".
     * A Drill with more questions keeps the same spare turns (budget minus 8).
     */
    public static final int DEFAULT_MAX_TURNS = 14;
    private static final int MAX_RUBRIC_CHARS = 10_000;
    private static final int MAX_SCENARIO_CHARS = 4_000;

    private final AssessmentTemplateRepository templates;
    private final QuestionDefinitionRepository questions;
    private final String defaultRubric = loadDefaultRubric();

    AssessmentTemplateService(AssessmentTemplateRepository templates, QuestionDefinitionRepository questions) {
        this.templates = templates;
        this.questions = questions;
    }

    /** The template of a technology (catalog name); created with the defaults on first use. */
    @Transactional
    public TemplateView forTechnology(String technology) {
        return view(templateOf(technology));
    }

    /** Creates or replaces the rubric and budget of a technology. Scenarios are kept. */
    @Transactional
    public TemplateView define(String technology, String hiddenRubric, int maxTurns) {
        if (hiddenRubric == null || hiddenRubric.isBlank() || hiddenRubric.length() > MAX_RUBRIC_CHARS) {
            throw new IllegalArgumentException("The rubric needs 1 to " + MAX_RUBRIC_CHARS + " characters.");
        }
        if (maxTurns < 1 || maxTurns > 50) {
            throw new IllegalArgumentException("maxTurns must be between 1 and 50.");
        }
        AssessmentTemplate template = templateOf(technology);
        template.update(hiddenRubric.strip(), maxTurns);
        return view(templates.save(template));
    }

    /** Adds a starting scenario the interviewer may use for question 1 of this technology's Drills. */
    @Transactional
    public void addScenario(String technology, String scenario) {
        if (scenario == null || scenario.isBlank() || scenario.length() > MAX_SCENARIO_CHARS) {
            throw new IllegalArgumentException("A scenario needs 1 to " + MAX_SCENARIO_CHARS + " characters.");
        }
        questions.save(new QuestionDefinition(templateOf(technology), scenario.strip()));
    }

    private AssessmentTemplate templateOf(String technology) {
        return templates.findByTopic(technology)
                .orElseGet(() -> templates.save(new AssessmentTemplate(technology, defaultRubric, DEFAULT_MAX_TURNS)));
    }

    private TemplateView view(AssessmentTemplate t) {
        List<String> scenarios = questions.findByTemplateId(t.getId()).stream().map(QuestionDefinition::getBaseScenario).toList();
        return new TemplateView(t.getTopic(), t.getHiddenRubric(), t.getMaxTurns(), scenarios);
    }

    private static String loadDefaultRubric() {
        try {
            return new ClassPathResource("assessment/default-rubric.md").getContentAsString(StandardCharsets.UTF_8).strip();
        } catch (IOException e) {
            throw new UncheckedIOException("Default rubric is missing", e);
        }
    }
}
