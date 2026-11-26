package com.idse.beta.interview.web;

import java.util.List;

/** Response item of {@code GET /api/interview/topics}: the topics of one area. */
public record TopicArea(String area, List<Item> topics) {

    /** One topic. {@code featured} topics are shown as suggestions; aliases are accepted when typed. */
    public record Item(String name, boolean featured, List<String> aliases) {
    }
}
