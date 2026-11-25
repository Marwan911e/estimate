package com.idse.beta.assessment.service;

import java.util.List;

/**
 * An assessment template as the other features see it. Server-side only: it holds the hidden rubric,
 * so it must never be mapped into a DTO ({@code interview} uses only the scenarios and the budget).
 */
public record TemplateView(String technology, String hiddenRubric, int maxTurns, List<String> scenarios) {
}
