package com.idse.beta.resume.service;

import java.util.UUID;

/** Published when the answers of a report are stored; the {@link ResumeEvaluator} starts after the commit. */
record ResumeSubmitted(UUID reportId) {
}
