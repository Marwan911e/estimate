package com.idse.beta.assessment.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import com.idse.beta.interview.service.TopicCatalog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

/** The blueprint per technology (TDR-006): rubric, turn budget and starting scenarios are data. */
@SpringBootTest
class AssessmentTemplateServiceTest {

    @Autowired
    AssessmentTemplateService templates;

    @Test
    void aTechnologyGetsADefaultTemplateOnFirstUseAndKeepsIt() {
        TemplateView first = templates.forTechnology("Terraform");
        TemplateView second = templates.forTechnology("Terraform");

        assertThat(first.technology()).isEqualTo("Terraform");
        assertThat(first.maxTurns()).isEqualTo(AssessmentTemplateService.DEFAULT_MAX_TURNS);
        assertThat(first.hiddenRubric()).contains("Beginner").contains("Senior");
        assertThat(first.scenarios()).isEmpty();
        assertThat(second).isEqualTo(first);
    }

    @Test
    void everyCatalogTechnologyHasItsOwnConcreteRubric() {
        TopicCatalog.byArea().values().stream().flatMap(java.util.List::stream).forEach(topic -> {
            String rubric = templates.forTechnology(topic.name()).hiddenRubric();
            assertThat(rubric).as(topic.name()).contains("What each level looks like in " + topic.name())
                    .contains("- Junior:").contains("- Mid-level:").contains("- Senior:");
        });
        assertThat(templates.forTechnology("Java").hiddenRubric()).contains("equals/hashCode");
        assertThat(templates.forTechnology("React").hiddenRubric()).contains("useEffect").doesNotContain("equals/hashCode");
    }

    @Test
    void aRubricEditedByHandIsNeverOverwrittenByTheBuiltInOne() {
        templates.define("Zig", "Our own Zig rubric", 14);

        assertThat(templates.forTechnology("Zig").hiddenRubric()).isEqualTo("Our own Zig rubric");
    }

    @Test
    void definingATemplateReplacesRubricAndBudgetButKeepsScenarios() {
        templates.addScenario("Flutter", "A list screen janks while scrolling.");

        TemplateView view = templates.define("Flutter", "  Own rubric for {{TECHNOLOGY}}  ", 9);

        assertThat(view.hiddenRubric()).isEqualTo("Own rubric for {{TECHNOLOGY}}");
        assertThat(view.maxTurns()).isEqualTo(9);
        assertThat(view.scenarios()).containsExactly("A list screen janks while scrolling.");
    }

    @Test
    void invalidTemplatesAreRejected() {
        assertThatThrownBy(() -> templates.define("Dart", " ", 12)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> templates.define("Dart", "x".repeat(10_001), 12)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> templates.define("Dart", "ok", 0)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> templates.define("Dart", "ok", 51)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> templates.addScenario("Dart", "")).isInstanceOf(IllegalArgumentException.class);
    }
}
