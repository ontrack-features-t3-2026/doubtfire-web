# UI-03 — Staff Pages Redesign Review

**Author:** Reem Alhazmi  
**Status:** Provisional recommendations pending Stage 2 browser testing

## Scope and revisions

I reviewed the Staff Task Inbox and Unit Task List to identify which T2 changes to port, rebuild or drop. The initial source comparison used upstream `doubtfire-lms/doubtfire-web` branch `11.1.x` at `d52215505` (`v11.1.0`) and the heads of PRs #537 and #545. The team’s integration branch has a separate revision.

| Team repository reference | Commit confirmed on 14 December 2026 |
| --- | --- |
| Integration target · `11.1.x` | [`2e161f70165a6e7e97eaebf1033e06573ef38e0c`](https://github.com/ontrack-features-t3-2026/doubtfire-web/commit/2e161f70165a6e7e97eaebf1033e06573ef38e0c) |
| Canonical T2 comparison · `t2-reference` | [`179b22c2188276752ff86cf9d2682a51b506933b`](https://github.com/ontrack-features-t3-2026/doubtfire-web/commit/179b22c2188276752ff86cf9d2682a51b506933b) |

## T2 dependencies

For the Staff Task Inbox, [#537](https://github.com/thoth-tech/doubtfire-web/pull/537) supplies TypeScript logic such as `emptyState`, `runEmptyStateAction` and `loadError`. [#543](https://github.com/thoth-tech/doubtfire-web/pull/543) covers the corresponding HTML template. Review these together so that the template displays the correct state and each control invokes the intended handler. [#545](https://github.com/thoth-tech/doubtfire-web/pull/545) covers the Batch Feedback dialog.

## Provisional findings and recommendations

| Area | Initial source finding | Priority | Proposed action |
| --- | --- | --- | --- |
| Inbox · Batch Feedback | #545 changes **Upload Zip** and **Close** to **Choose zip file** and **Cancel**, reorganises the instructions and retains the click handler. | Low | **Port** the labels and layout after checking the dialog workflow. |
| Inbox · Empty results | The #537 logic selects contextual actions such as **Clear search** and **Show all students**. Their presentation depends on the #543 template. | Medium | **Rebuild** around the team’s current filters. |
| Inbox · Failed load | #537 distinguishes a failed request from an empty result. The template must expose the recovery action. | Medium | **Rebuild** retry feedback while preserving active filters. |
| Inbox · Sorting | The upstream baseline offers **Longest waiting** and **Feedback deadline**. The #537 comparison shows task-definition ordering. | Medium | **Drop** the proposed wholesale replacement to retain both existing choices. |
| Inbox · Row actions | The #537 comparison distinguishes keyboard focus from pointer hover. | Medium | **Rebuild** focus handling if keyboard users cannot reach the same actions. |
| Unit Task List · Filters | The #537 comparison shows a status picker, clear actions and logic to retain the open task when search hides its row. | Medium | **Rebuild** using current routing and filters. |
| Unit Task List · Selection | The #537 comparison uses a native button, focus styling and `aria-pressed`. | Medium | **Port** the button pattern if current keyboard or selection feedback is insufficient. |
| Unit Task List · Indicators | The comparisons show changes to icon sizes, theme styles and accessible labels. | Low | **Rebuild** unclear indicators. **Drop** isolated size changes if existing indicators are legible. |

Check Angular Material dialogs, menus and selects, `app-panel-collapse-button` and the `ot-*` theme utilities before adapting templates.

## Source evidence

The links below point to files confirmed in both team revisions. Initial PR-head differences can include branch history. Check each proposed change against these snapshots before implementation.

| Source | Team 11.1.x | Canonical T2 |
| --- | --- | --- |
| Batch Feedback dialog (A3) | [HTML](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/states/tasks/inbox/directives/staff-task-list/batch-feedback-workflow-dialog/batch-feedback-workflow-dialog.component.html) | [HTML](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/179b22c2188276752ff86cf9d2682a51b506933b/src/app/units/states/tasks/inbox/directives/staff-task-list/batch-feedback-workflow-dialog/batch-feedback-workflow-dialog.component.html) |
| Inbox state and actions | [TypeScript](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/states/tasks/inbox/directives/staff-task-list/staff-task-list.component.ts) | [TypeScript](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/179b22c2188276752ff86cf9d2682a51b506933b/src/app/units/states/tasks/inbox/directives/staff-task-list/staff-task-list.component.ts) |
| Inbox controls | [HTML](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/states/tasks/inbox/directives/staff-task-list/staff-task-list.component.html) | [HTML](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/179b22c2188276752ff86cf9d2682a51b506933b/src/app/units/states/tasks/inbox/directives/staff-task-list/staff-task-list.component.html) |
| Unit Task List controls (A4) | [HTML](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component.html) | [HTML](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/179b22c2188276752ff86cf9d2682a51b506933b/src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component.html) |
| Unit Task List selection and filtering | [TypeScript](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component.ts) | [TypeScript](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/179b22c2188276752ff86cf9d2682a51b506933b/src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component.ts) |

## Stage 2 browser verification

All checks below are pending. Record the tested commit, browser, staff role, observed result and screenshots before confirming the recommendations.

| Scenario | Steps | Expected result |
| --- | --- | --- |
| Empty inbox | Search for a non-matching term, then test a student filter with no matches. | Each state explains why the list is empty. **Clear search** or **Show all students** restores matching rows without resetting unrelated filters. |
| Failed load and retry | With filters active, simulate a failed request. Restore connectivity and select **Retry**. | An error appears separately from empty results. Retry reloads the same query and clears the error on success. |
| Keyboard navigation | Without a mouse, Tab through inbox actions and Unit Task List rows. Activate a row with Enter or Space. Repeat at a narrow width. | Actions remain reachable, focus is visible and the selected task is distinguishable from the focused row. |
| Unit filters | Open a task, hide its row with search, then try **Clear search** and **Clear status filter** independently. | The open task stays selected. Each action clears only its own filter. |
| Batch Feedback | Open the dialog, choose a test ZIP, cancel and reopen. Then complete the workflow with valid test data. | The picker opens, cancelling submits nothing and the valid ZIP follows the existing upload workflow. |
| Sorting and indicators | Switch between both existing sort options and inspect icons and accessible names. | Rows follow the selected order and indicators remain understandable at desktop and narrow widths. |
