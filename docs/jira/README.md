# Jira export (course Step 3)

The team board lives in Jira (project **TBW** on scrumproj.atlassian.net). The shareable export:

- `TBW-jira-export.xlsx`: Overview sheet (counts and progress per epic) and Issues sheet (every epic,
  story and task with description, acceptance criteria and status; keys link to Jira).
- `TBW-jira-export.csv`: the same issues as plain CSV (UTF-8), one column each for description,
  acceptance criteria and status.

Both are built by `export_jira.py` from a JQL search result (`project = TBW ORDER BY key ASC`) saved as
JSON: `python export_jira.py <result.json>`. The acceptance criteria added on 2026-11-26 to the 54 issues
that had none are kept in `acceptance_criteria.py`.

# Jira import (first setup)

`estimate-jira-import.csv` holds the project as Jira issues, built from the
`feature/clickable-prototype` branch (`docs/features_history.md`, `docs/feature-backlog.md`,
`docs/brainstorming.md`, `docs/decisions/`): 10 epics, 47 stories, 3 tasks. Built work is
**Done**, the Post-MVP backlog and open team decisions are **To Do**.

The source is `issues_part1.py` and `issues_part2.py`. Edit those, then regenerate the CSV.

## Import

1. Jira → **Settings (gear) → System → External system import → CSV** (or in a project:
   **⋯ → Import issues**).
2. Upload `estimate-jira-import.csv`, encoding UTF-8, delimiter `,`.
3. Choose the target project (for example the team's estimate project).
4. Map the fields:
   - `Issue Id` → Issue Id, `Parent Id` → Parent Id (links stories to their epic)
   - `Issue Type` → Issue Type, `Summary` → Summary, `Description` → Description
   - `Epic Name` → Epic Name (only in company-managed projects; skip in team-managed ones)
   - `Status` → Status (map "Done" and "To Do" to the project's statuses)
   - all `Labels` columns → Labels
5. Run the import and check one epic: its stories should appear as children.
