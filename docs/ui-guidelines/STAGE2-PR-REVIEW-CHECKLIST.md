# Stage 2 UI PR review checklist

Use this with the [UI standards review draft](UI-STANDARDS.md) and the team's [PR template](https://github.com/ontrack-features-t3-2026/team-guide/blob/main/templates/pull_request_template.md). A proposed visual convention becomes an agreed standard only after team review. Mark items not applicable with a brief reason.

- [ ] The PR matches one Planner card, targets team `11.1.x`, and contains no unrelated changes.
- [ ] The PR names the current UI pattern it changes and explains any departure from it, with source or Stage 1 evidence.
- [ ] Existing Angular Material controls and components are reused where suitable; new controls or shared selectors have a stated reason and affected surfaces are checked.
- [ ] Default, hover, keyboard focus, selected, disabled and error states are checked where relevant. Focus and selection are visibly different.
- [ ] Tab reaches every interactive control in a logical order; Enter/Space works as appropriate; accessible names and selected state are exposed; mouse and keyboard produce equivalent results.
- [ ] Focus remains visible on light and primary surfaces, in overlays, at narrow widths and at 200% zoom.
- [ ] Phone portrait and landscape checks show readable task list/details, reachable tabs and filters, and a return path where the view changes; no clipped content or unexpected horizontal scroll.
- [ ] Loading, true empty, filtered empty and failed request states are distinguished where relevant; recovery actions work without losing unrelated filters or permissions.
- [ ] Affected student, tutor, convenor and admin journeys are checked as applicable; existing routes, observed units, task actions, inbox sorts and role restrictions still work.
- [ ] Relevant tests cover changed behaviour; web lint and build results are reported accurately, including commands and any failures or omissions.
- [ ] PR evidence includes tested role, browser, viewport, zoom, before/after screenshots for visible changes, and synthetic data only.
- [ ] The PR description links its Planner card and relevant Stage 1 findings, states open design decisions, and uses the team PR template.
