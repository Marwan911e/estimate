package com.idse.beta.interview.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TopicCatalogTest {

    @Test
    void resolvesNamesAndAliasesIgnoringCaseAndSpaces() {
        assertThat(TopicCatalog.resolve("java")).hasValue("Java");
        assertThat(TopicCatalog.resolve("  Spring   Boot ")).hasValue("Spring Boot");
        assertThat(TopicCatalog.resolve("TS")).hasValue("TypeScript");
        assertThat(TopicCatalog.resolve("html")).hasValue("HTML & CSS");
    }

    @Test
    void unknownWordsDoNotResolve() {
        assertThat(TopicCatalog.resolve("banana")).isEmpty();
        assertThat(TopicCatalog.resolve("")).isEmpty();
        assertThat(TopicCatalog.resolve(null)).isEmpty();
    }

    @Test
    void closeTyposSuggestTheCatalogName() {
        assertThat(TopicCatalog.closest("Kaffk")).hasValue("Kafka");
        assertThat(TopicCatalog.closest("djnago")).hasValue("Django");
        assertThat(TopicCatalog.closest("postgress")).hasValue("PostgreSQL");
        assertThat(TopicCatalog.closest("Jvaa")).isEmpty(); // 4 characters: distance 2 is too far
        assertThat(TopicCatalog.closest("Jav")).hasValue("Java");
        assertThat(TopicCatalog.closest("F#")).isEmpty(); // too short to call it a typo of C#
        assertThat(TopicCatalog.closest("xqzvbn")).isEmpty();
        assertThat(TopicCatalog.closest(null)).isEmpty();
        assertThat(TopicCatalog.distance("kitten", "sitting")).isEqualTo(3);
    }

    @Test
    void everyTopicPassesTheTopicCharacterRule() {
        // Catalog names go into the prompt, so they must pass the same check as typed topics.
        for (TopicCatalog.Topic topic : TopicCatalog.all()) {
            assertThat(InterviewRules.technology(topic.name())).isEqualTo(topic.name());
        }
    }
}
