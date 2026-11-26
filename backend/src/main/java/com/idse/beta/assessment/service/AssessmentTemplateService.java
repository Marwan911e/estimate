package com.idse.beta.assessment.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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
 * A technology without a template gets one with the built-in rubric (technology-rubrics.md) and the
 * default budget, so every catalog technology works at once and the team refines a template by
 * editing its row (or {@link #define}). A rubric edited by hand is never overwritten.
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
    private final Map<String, String> technologyRubrics = loadTechnologyRubrics();

    AssessmentTemplateService(AssessmentTemplateRepository templates, QuestionDefinitionRepository questions) {
        this.templates = templates;
        this.questions = questions;
    }

    /** The template of a technology (catalog name); created with the built-in rubric on first use. */
    @Transactional
    public TemplateView forTechnology(String technology) {
        if (!technologyRubrics.containsKey(technology) && templates.findByTopic(technology).isEmpty()) {
            // A custom technology (not in the catalog): the generic rubric, and no row per typed name.
            return new TemplateView(technology, customRubric(technology), DEFAULT_MAX_TURNS, List.of());
        }
        return view(templateOf(technology));
    }

    private String customRubric(String technology) {
        return defaultRubric + "\n\nThere is no specific rubric for " + technology
                + ": judge the answers against common practice for it at work.";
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
        String builtIn = builtInRubric(technology);
        AssessmentTemplate template = templates.findByTopic(technology)
                .orElseGet(() -> templates.save(new AssessmentTemplate(technology, builtIn, DEFAULT_MAX_TURNS)));
        if (template.getHiddenRubric().equals(defaultRubric) && !builtIn.equals(defaultRubric)) {
            // Created before the technology had its own rubric and never edited: take the built-in one.
            template.update(builtIn, template.getMaxTurns());
            templates.save(template);
        }
        return template;
    }

    /** The generic level list plus what each level looks like in this technology. */
    private String builtInRubric(String technology) {
        String specific = technologyRubrics.get(technology);
        if (specific == null) {
            return defaultRubric;
        }
        return defaultRubric + "\n\nWhat each level looks like in " + technology + ":\n" + specific;
    }

    private TemplateView view(AssessmentTemplate t) {
        List<String> scenarios = questions.findByTemplateId(t.getId()).stream().map(QuestionDefinition::getBaseScenario).toList();
        return new TemplateView(t.getTopic(), t.getHiddenRubric(), t.getMaxTurns(), scenarios);
    }

    /** Sections of technology-rubrics.md: "## Name" followed by its bullet lines. */
    private static Map<String, String> loadTechnologyRubrics() {
        try {
            String text = new ClassPathResource("assessment/technology-rubrics.md").getContentAsString(StandardCharsets.UTF_8)
                    .replace("\r\n", "\n").replaceAll("(?s)<!--.*?-->", "");
            Map<String, String> sections = new LinkedHashMap<>();
            for (String block : text.split("(?m)^## ")) {
                int newline = block.indexOf('\n');
                if (newline > 0 && block.contains("- Junior:")) {
                    sections.put(block.substring(0, newline).strip(), block.substring(newline + 1).strip());
                }
            }
            return sections;
        } catch (IOException e) {
            throw new UncheckedIOException("Technology rubrics are missing", e);
        }
    }

    private static String loadDefaultRubric() {
        try {
            return new ClassPathResource("assessment/default-rubric.md").getContentAsString(StandardCharsets.UTF_8)
                    .replace("\r\n", "\n").strip();
        } catch (IOException e) {
            throw new UncheckedIOException("Default rubric is missing", e);
        }
    }
}
