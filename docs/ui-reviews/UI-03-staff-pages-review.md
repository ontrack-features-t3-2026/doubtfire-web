# UI-03 — Staff Pages Redesign Review

**Author:** Reem Alhazmi  
**Status:** Draft for Kent  
**Baseline:** `11.1.x` at `d52215505` (`v11.1.0`)

## Overview

I reviewed the Staff Task Inbox and Unit Task List against the T2 changes in [Web PR #545](https://github.com/thoth-tech/doubtfire-web/pull/545/changes) and [Web PR #537](https://github.com/thoth-tech/doubtfire-web/pull/537/changes).

## Findings and recommendations

| Area | Finding | Priority | Recommendation |
| --- | --- | --- | --- |
| Staff Task Inbox — Batch Feedback | The baseline uses **Upload Zip** and **Close**. #545 uses **Choose zip file** and **Cancel**, reorganises the ZIP instructions, and keeps the same click handler. | Low | **Port** the clearer labels and instruction layout. Verify the file picker and cancel actions. |
| Staff Task Inbox — empty results | #537 adds contextual messages and actions such as **Clear search** and **Show all students**. | Medium | **Rebuild** the empty states around the existing `11.1.x` filters. |
| Staff Task Inbox — failed load | #537 adds a distinct load-error state. | Medium | **Rebuild** retry feedback using the current request and filter logic. Verify the retry control in the browser. |
| Staff Task Inbox — sorting | The baseline supports **Longest waiting** and **Feedback deadline**. The #537 version offers task-definition ordering. | Medium | **Drop** wholesale replacement of the baseline sorting controls. |
| Staff Task Inbox — row actions | The #537 code tracks keyboard focus separately from pointer hover. | Medium | **Rebuild** if keyboard testing confirms a gap in the baseline. |
| Unit Task List — search and status filter | The #537 comparison shows a status picker, a no-results message and clear actions. It also shows logic to keep the open task selected when text search hides it from the list. | Medium | **Rebuild** around current routing and filter behaviour. |
| Unit Task List — row selection | The #537 comparison uses a native button with a focus style and `aria-pressed`. | Medium | **Port** if keyboard testing confirms a gap. Check Tab, Enter and the selected state. |
| Unit Task List — visual indicators | The comparisons show changes to icon sizing, theme styles and accessible labels. | Low | **Rebuild** indicator styling where needed. **Drop** isolated size changes if the baseline renders correctly. |

## Shared dependencies

Check Angular Material dialogs, menus and selects, `app-panel-collapse-button`, and the `ot-*` theme utilities before adapting the templates.

## Evidence and limitations

- **A3 — Batch Feedback:** The code comparison shows the button label changes and the retained click handler in `batch-feedback-workflow-dialog.component.html`.
- **A4 — Unit Task List:** The code comparison shows the no-results message and the **Clear search** and **Clear status filter** actions in `unit-task-list.component.html`.
- The baseline was compared with the two PR heads. Some differences may come from branch history. The canonical `t2-reference` revision, browser behaviour and runtime screenshots are pending verification.
