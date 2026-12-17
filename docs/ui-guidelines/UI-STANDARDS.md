# Stage 2 UI standards (review draft)

## Purpose and status

This is a shared reference for the four Stage 2 UI tasks, based on the team web `11.1.x` at [`2e161f701`](https://github.com/ontrack-features-t3-2026/doubtfire-web/commit/2e161f70165a6e7e97eaebf1033e06573ef38e0c), the four Stage 1 reports, and the local concept boards named below. It guides implementation reviews; it changes no application behaviour. **Proposed** items need team agreement and a separate implementation PR. **Existing** means verified in that revision of `11.1.x`; it does not mean every current interaction passes accessibility checks. **Deferred** means outside this documentation card and not approved for implementation.

Stage 1 Port / Rebuild / Drop labels describe review recommendations, not implementation approval. Recheck the base and relevant feature PRs when an implementation task begins.

## Verified current baseline

| Area | Classification and evidence |
| --- | --- |
| Theme | **Existing:** [Material M2 light theme](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/theme.scss) defines primary, accent and warn palettes and typography. [Tailwind configuration](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/tailwind.config.js) extends two Formatif colours and `fl-sm`, `fl-md`, `fl-lg`, `fl-xl` screens. [Global styles](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/styles.scss) load Material and Tailwind. A shared dark token system or appearance preference is not present in this baseline. |
| Header | **Existing:** the [unit dropdown](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/common/header/unit-dropdown/unit-dropdown.component.scss) is capped at `min(400px, calc(100vw - 16px))`, from merged [PR #9](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/9). The [unit trigger template](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/common/header/unit-dropdown/unit-dropdown.component.html) uses `f-unit-code` when a unit is selected; the Stage 1 keyboard concern still needs a runtime fix. The avatar sizing fix from [PR #10](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/10) is already merged. |
| Tasks and forms | **Existing:** the [student dashboard](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/projects/states/dashboard/project-dashboard/project-dashboard.component.html) uses an active split-panel task list and detail layout. The [staff inbox](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/states/tasks/inbox/inbox.component.html) uses split panels on desktop but switches below 600 px to separate mobile list and detail views with a "Back to inbox" button; its [breakpoint logic](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/states/tasks/inbox/inbox.component.ts) uses `max-width: 599.98px`. The [unit task list](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component.html) has selected-row styling but a click-only list item in the inspected markup. The [profile form](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/common/edit-profile-form/edit-profile-form.component.html) places First and Second Name in one `fxLayout="row"`. |
| Feedback | **Existing:** the [staff task list](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/units/states/tasks/inbox/directives/staff-task-list/staff-task-list.component.html) uses `ngx-skeleton-loader` while loading and a basic zero-result icon. This is not the distinct filtered-empty/error/retry flow shown in the concept board. |

## Principles for Stage 2

- **Proposed:** Preserve current routes, role permissions, sorting, filters and task actions while improving presentation. Verify both student and staff paths for shared components.
- **Proposed:** Use existing Angular Material controls and the local page conventions where they fit. Check their actual rendered keyboard and pointer states before changing global styles.
- **Proposed:** Make task status, selection, focus, loading and errors understandable through text or semantics as well as colour. Focus and selection must remain distinguishable when focus moves.
- **Deferred:** A full T2 theme, dark mode, account-synced appearance preference, shared panel framework and wholesale page replacement. [UI-01](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/4) found dependency and compatibility work for these.

## Colours and typography

| Item | Classification and guidance |
| --- | --- |
| Brand palette | **Existing:** primary `#3939FF` and accent `#4194F4` are palette 500 in [`src/theme.scss`](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/theme.scss). `#E7E7FF` is the `formatif-blue-lighter` Tailwind extension. Warn palette 500 is `#EF4444`. Reuse established meanings; verify rendered contrast for each background and state. |
| Type | **Existing:** Material typography uses Grotesk for headings and Inter with fallbacks for body, labels, captions and buttons in [`src/theme.scss`](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/theme.scss). The configured body levels are 15/24 px and 14/20 px, not a universal 16 px body rule. |
| Board colours and type | **Proposed:** the UI Foundations board reuses the verified brand values but adds neutral swatches, page title 32 px, section heading 24 px and body 16 px examples. These are design suggestions, not a current token contract. Approve accessible colour pairs and type scale in context before generalising them. |

## Spacing and layout

- **Existing:** spacing is set through a mix of Material, Tailwind and page SCSS; [`src/styles.scss`](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/styles.scss) has 30 px main-view padding variables. No verified shared 4/8/12/16/24/32 px spacing or 4/10/18 px radius token scale exists.
- **Proposed:** align spacing with adjacent controls on the same page, allow text to wrap, and keep content and actions within the available panel width. The UI Foundations board's spacing and radii are candidates for later agreement, not mandatory values.
- **Existing:** Tailwind has the `fl-*` screen extensions above; components also use their own media queries and layout logic. Do not infer a single app-wide responsive breakpoint from the board.

## Interactive states and keyboard focus

- **Existing:** Angular Material buttons, menus, form fields and list surfaces are used in the [header](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/common/header/header.component.html), [profile](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/common/edit-profile-form/edit-profile-form.component.html) and task pages. Existing hover and selected styles do not establish a consistent keyboard focus indicator. UI-01 found weak Save Profile focus; UI-04 found weak menu focus and unreachable task rows.
- **Proposed:** for each interactive control, review default, hover, keyboard focus, selected, disabled and error states where applicable. A keyboard focus indicator should be clearly visible on light and brand-coloured surfaces, including at 200% zoom. A focused task row must differ from the selected task; a disabled state needs a meaningful label or context, not only muted colour. The Component and Keyboard States board illustrates this behaviour, but its blue double ring is not an approved style.
- **Proposed:** use a native interactive element where a row or trigger acts as a button; ensure Tab reaches it, Enter/Space activation works according to that element, its name explains the action and its selected state is programmatically exposed. Keep pointer and keyboard results equivalent. Coordinate any shared focus treatment with the unit menu and Material controls before applying broad selectors.
- **Deferred:** a specific focus mixin, CSS selector, ring thickness or Angular API. [UI-01 reviewer suggestions](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/4) mention Material strong focus indicators, but adoption needs compatibility and visual testing.

## Responsive behaviour

- **Existing:** the unit dropdown now fits a narrow viewport without growing beyond its desktop cap. The student dashboard retains its active split-panel layout; the staff inbox already has separate mobile list and detail views below 600 px and a "Back to inbox" control. [UI-04](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/6) documented phone portrait detail clipping, hidden staff tabs, profile overflow and 200% zoom pressure. The merged menu/avatar fixes resolve only their own reported issues.
- **Proposed:** give the student task list and details readable, reachable space at narrow widths; reuse and improve the staff inbox's existing mobile list/detail flow rather than replacing it without evidence. Verify portrait and landscape, the staff return path and any proposed student return path, visible tab navigation, filter access, and keyboard focus after changing view. The Responsive Task Layout board proposes refinements; its route and state behaviour need design review.
- **Proposed:** check profile name fields and header actions at narrow widths with realistic long labels. Test browser zoom at 200% in a constrained window; test by available CSS space rather than treating one phone size as sufficient.
- **Deferred:** adopting T2 panel components or setting a universal mobile breakpoint from the concept board. [UI-04](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/6) recommends task layout improvements; evaluate its findings against the existing staff mobile flow before replacing that flow.

## Loading, empty and error states

- **Existing:** staff inbox loading skeletons are already present in the inspected template. The basic zero-result state does not by itself explain whether filters removed all matches or a request failed.
- **Proposed:** distinguish loading, truly no tasks, filtered no matches and request failure. Use specific copy, status announcements and a working action where appropriate. For example, clearing a search should preserve unrelated filters; retry should use the current query and show failure again if needed. A skeleton is feedback for pending work, not a substitute for an error message.
- **Proposed:** use the Loading, Empty and Error States board for presentation discussion, then confirm copy, state ownership, accessibility and recovery with the actual staff inbox flow. [UI-03](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/12) notes that T2's inbox state logic and template come from separate upstream PRs [#537](https://github.com/thoth-tech/doubtfire-web/pull/537) and [#543](https://github.com/thoth-tech/doubtfire-web/pull/543); its browser checks remain pending.

## Student and staff consistency

- **Proposed:** share the same focus, selection, state copy principles and responsive acceptance checks across task lists. Keep role-specific actions and permissions intact. Do not copy staff-only filters into student pages or remove staff sorting choices for visual parity.
- **Existing:** the [Home template](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/home/states/home/home.component.html) includes "Units you observe". The project dashboard is nested under `/projects/:projectId/dashboard` in [routes](https://github.com/ontrack-features-t3-2026/doubtfire-web/blob/2e161f70165a6e7e97eaebf1033e06573ef38e0c/src/app/app.routes.ts). [UI-02](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/3) warns that T2's separate `/dashboard`, target-grade control and demo-only Peer Progress have different purposes or dependencies.
- **Deferred:** replacing current student navigation, grade-information controls, observed units or staff inbox sorts with a T2 screenshot's treatment. Require a separate behavioural decision and tests.

## Applying this to the next cards

| Task | Proposed guidance and coordination |
| --- | --- |
| UI-S2-01B, Kent: shared keyboard focus | Agree one visible focus treatment across Material buttons, menus, profile and task rows. Coordinate ownership of unit-menu and task-row styles with Viru and Faialo; check light surfaces and primary buttons. |
| UI-S2-02, Viru: Student Task List keyboard access | Make task rows reachable and activatable, expose selected state, preserve search/filter and route behaviour. Coordinate shared list styling and focus rules with UI-S2-01B and Faialo's layout work. |
| UI-S2-03, Reem: Staff Inbox states | Separate loading, no tasks, filtered empty and failure/retry; retain filters, sorting and staff permissions. Coordinate shared state presentation and task-list markup with Kent and Faialo. |
| UI-S2-04, Faialo: mobile task detail | Improve the student's narrow task list/detail layout and return path; reuse and refine the staff inbox's existing mobile list/detail flow and "Back to inbox" control. Preserve tabs and active task. Coordinate task-row focus and shared layout changes with Viru and Reem. |

Each card needs its own branch, PR, scope decision and evidence. Confirm shared-file ownership before concurrent edits.

## Testing expectations for implementation PRs

**Proposed:** test the interaction with keyboard and mouse; inspect focus and selection separately; verify a narrow phone viewport, landscape and 200% zoom; check loading, no-data, filtered-empty and API-error cases when the feature has them; and repeat affected journeys as student and staff. Record browser, viewport, role, observed result and screenshots using synthetic data. Run relevant tests, lint and build according to the team guide. A static board or source-only review cannot prove accessibility or runtime behaviour. Use the [Stage 2 review checklist](STAGE2-PR-REVIEW-CHECKLIST.md).

## Visual references and open decisions

The local design kit contains four **proposed** boards: **UI Foundations**, **Component and Keyboard States**, **Loading, Empty and Error States**, and **Responsive Task Layout**. They are not an approved Figma cloud file or company design system. The first board matches selected brand values but proposes neutral colours, type sizes, spacing and radii. The second proposes a ring and selected-row appearance absent from the current shared styles. The third proposes distinct staff inbox states beyond the current template. The fourth proposes improvements to phone list/detail navigation: the staff inbox already has a mobile list/detail flow, while the active student dashboard still uses split panels. The board does not imply that all mobile navigation is absent.

**Open decisions:** approve accessible colour pairs and type/spacing scales; choose and test the shared focus treatment; decide how a selected unit trigger and task rows become keyboard accessible; agree mobile task navigation and a return path; agree staff state copy and recovery semantics; determine whether any shared loading/empty component is worth introducing. **Deferred:** dark mode, account theme sync, wholesale T2 theme/panel adoption and broader lint-rule rollout. UI-03 recommendations still need browser verification and a renewed reviewer decision; UI-04 has one unresolved narrow-viewport task-row keyboard review thread.

## Stage 1 evidence

- [UI-01: Theme and shared components](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/4) — proposed selective Port/Rebuild/Drop choices; approved with nonblocking focus, CSP and phone-layout suggestions.
- [UI-02: Student pages](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/3) — approved after clarifying observed units, dashboard routes, grade controls and demo-only Peer Progress; navigation and task accessibility still require implementation checks.
- [UI-03: Staff pages](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/12) — revised after changes requested; recommendations remain provisional while browser checks and renewed review are pending.
- [UI-04: Mobile and accessibility](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/6) — approved after revisions; its keyboard check for task rows at a narrow viewport is still an unresolved comment. Its unit-menu width and avatar fixes are now merged as [#9](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/9) and [#10](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/10).
