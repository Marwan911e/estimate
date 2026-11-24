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
    void everyTopicPassesTheTopicCharacterRule() {
        // Catalog names go into the prompt, so they must pass the same check as typed topics.
        for (TopicCatalog.Topic topic : TopicCatalog.all()) {
            assertThat(InterviewService.normalizeTopics(java.util.List.of(topic.name()))).containsExactly(topic.name());
        }
    }
}
