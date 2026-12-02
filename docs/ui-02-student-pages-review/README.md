
# UI-02 — Student Pages Redesign Review

**Project:** OnTrack (Doubtfire)

**Organisation:** Thoth Tech

**Team:** Features — UI & Redesign

**Task:** UI-02 — Review Student Pages Redesign

**UI Lead:** Kent Huynh

**Review period:** Trimester 3, 2026

**Report date:** 30 November 2026

**Branches compared:** `11.1.x` and `t2-reference`

**Review method:** Source-code comparison and screenshots

## 1. Overview

This report reviews the Student Home, Student Dashboard and Student Task List pages in OnTrack.

The objective is to compare the T2 student redesign with the current `11.1.x` branch and identify useful improvements for the UI team.

The review focuses on:

- Layout and navigation
- Loading and empty states
- Search, sorting and filtering
- Student progress information
- Accessibility
- Responsive design
- Recommendations to Port, Rebuild or Drop features

**Review status:** Source-code comparison completed for all three assigned pages. Visual, functional and accessibility testing remain pending.

## 2. Method

I compared the relevant HTML and SCSS files in the `11.1.x` and `t2-reference` branches.

I inspected differences in UI structure, controls, styling and accessibility attributes.

I also collected screenshots from GitHub to document important differences.

This is a source-code review. The findings describe potential improvements, not confirmed runtime bugs.

The T2 changes should be tested for compatibility before being integrated into `11.1.x`.

## 3. Student Home Review

### Files Reviewed

`src/app/home/states/home/home.component.html`

- Current `11.1.x`: 191 lines
- T2 `t2-reference`: 320 lines

### Findings

| Area | Difference identified | Potential benefit |
|---|---|---|
| Layout | T2 uses a more structured page layout | Easier navigation |
| Unit Hub | T2 adds a Unit Hub shortcut | Faster access to unit features |
| Loading states | T2 adds skeleton loading placeholders | Clearer loading feedback |
| Empty states | T2 provides more descriptive messages | Helps explain missing information |
| Unit cards | T2 redesigns student unit cards | More consistent presentation |
| Navigation | T2 provides clearer links to tasks, planning and previous units | Easier access to important pages |
| Accessibility | T2 includes additional accessibility attributes | Better support for assistive technology |
| Responsive layout | T2 includes responsive layout structures | Potentially better mobile experience |


### Regression Risk — Units You Observe

The current `11.1.x` Student Home includes a "Units you observe" section. The T2 redesign appears to remove this section.

Replacing the current Home layout with the T2 version could cause students to lose access to observed units.

**Recommendation:** Preserve the existing "Units you observe" section, including its visibility conditions and navigation, when adapting the T2 redesign. Verify this functionality with suitable student test data before release.


### Navigation Shortcuts and Dependencies

The T2 redesign adds several direct navigation shortcuts to Student Home. These are new entry points on the Home page, but they are not necessarily new features.

**Existing navigation in `11.1.x`:**
- All units: `/view-all-units`
- Previous units: `/view-all-projects`
- Unit task inbox: `/units/{unitId}/tasks/inbox`
- Project dashboard: `/projects/{projectId}/dashboard`

**Additional shortcuts in T2:**
- Unit Hub: `/unit-hub`
- Dashboard: `/dashboard`
- Task Planner: `/projects/{projectId}/plan`
- Unit Students: `/units/{unitId}/students`

**Route and component dependencies:**

- Dashboard: A `dashboard` route exists in the current `app.routes.ts`.
- Task Planner: A `plan` route referencing `ProjectPlanComponent` exists. Its parent route and project ID requirements must be preserved.
- Unit Hub: No matching route was found in the initial `11.1.x` TypeScript search. Its destination must be confirmed before adding this shortcut.
- Unit Students: The exact unit-level students route and required component were not confirmed by the initial search. Further verification is required.

**Recommendation:** Port useful shortcuts only after confirming their destination routes, components, required IDs and user permissions. Preserve existing navigation and the "Units you observe" section. Do not assume all T2 shortcuts work in `11.1.x` without testing.


### Recommendations

**Port**

- Improved loading indicators
- More helpful empty-state messages
- Useful navigation shortcuts
- Accessibility enhancements

**Reason:** These changes could make the page easier to understand and navigate.

**Rebuild**

- Adapt the redesigned student unit cards while preserving current functionality.

**Reason:** The new card layout could improve readability, but the current navigation and unit information must remain available.

**Drop**

- No specific functionality is recommended for removal at this stage.

### Priority

**Medium to High — provisional**

The improvements could help students navigate their units and understand their progress.

### Evidence

Source-code screenshots:

- [Current Student Home — Part 1](screenshots/student-home-11.1x-part-1.png)
- [T2 Student Home — Part 1](screenshots/student-home-t2-part-1.png)
- [T2 Student Home — Part 8](screenshots/student-home-t2-part-8.png)

### Dashboard Route Dependencies — Clarification

In the current `11.1.x` implementation, the project dashboard is accessed through the nested route `/projects/:projectId/dashboard`.

The T2 redesign introduces a separate top-level `/dashboard` route for the cross-unit dashboard.

These routes serve different purposes. The T2 `/dashboard` route is not a direct replacement for the existing project dashboard.

**Regression risk:** Replacing the existing project dashboard navigation with `/dashboard` could change student navigation behaviour or remove access to project-specific information.

**Recommendation:** Preserve `/projects/:projectId/dashboard` and its existing functionality. Review the T2 cross-unit `/dashboard` route and its component dependencies separately before integration into `11.1.x`.

## 4. Student Dashboard Review

### Files Reviewed

- `src/app/projects/states/dashboard/directives/progress-dashboard/progress-dashboard.component.html`
- `src/app/projects/states/dashboard/directives/progress-dashboard/progress-dashboard.component.scss`

### Findings

| Area | Difference identified | Potential benefit |
|---|---|---|
| Theme colours | T2 uses more shared theme colours instead of fixed colours | Improved theme consistency |
| Task Planner | T2 changes the arrangement of planning and grade information | Clearer organisation |
| Grade controls | Current `11.1.x` uses grade-information buttons, while T2 introduces a target-grade dropdown | These controls serve different purposes; this is a behavioural change, not just a visual improvement |
| Progress layout | T2 rearranges Progress Burndown and Task Statuses | Easier access to progress information |
| Responsive design | T2 introduces container-responsive styling | More flexible layout |
| Peer Progress | T2 includes a demo-only Peer Progress dashboard component | Requires further integration and testing before production use |


### Grade Controls — Behavioural Difference

The current `11.1.x` dashboard contains grade-information buttons, while the T2 redesign introduces a target-grade dropdown.

These controls serve different purposes. Therefore, the T2 dropdown should not be treated as a direct visual replacement for the existing buttons.

**Regression risk:** Replacing the current controls without checking their behaviour could remove existing grade-related functionality.

**Recommendation:** Preserve the existing grade-information functionality. Review the T2 target-grade dropdown separately and verify its behaviour, data dependencies and compatibility before integration.


### Peer Progress — Demo-Only Component

The T2 redesign includes a Peer Progress dashboard component. However, this component is currently demo-only and is not ready for production use.

**Integration risk:** The component requires further integration with the current `11.1.x` application. Its data sources, permissions and behaviour must be verified.

**Recommendation:** Do not port Peer Progress directly into production. Review its dependencies, complete the necessary integration and test it with appropriate student data before considering implementation.

**Priority:** Further investigation required.


### Recommendations

**Port**

- Shared theme styling
- Useful keyboard-focus and accessibility styling
- Responsive styling where compatible

**Reason:** These changes could improve consistency, readability and accessibility.

**Rebuild**

- Adapt the Task Planner and grade selection layout.
- Review the target-grade dropdown.
- Review the Progress Burndown and Task Statuses arrangement.
- Review the conditional Peer Progress component.

**Reason:** These changes may improve usability, but existing functionality and permissions must be preserved.

**Drop**

- No specific dashboard functionality is recommended for removal.

### Priority

**Medium — provisional**

The redesign contains useful presentation improvements, but functional compatibility needs testing.

### Evidence

Source-code screenshots:

- [Current Dashboard — Part 1](screenshots/dashboard-11.1x-part-1.png)
- [T2 Dashboard — Part 1](screenshots/student-dashboard-t2-part-1.png)
- [Dashboard Styling Evidence](screenshots/progress-dashboard-styling-1.png)

## 5. Student Task List Review

### Files Reviewed

`src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component.html`

- Current `11.1.x`: 272 lines
- T2 `t2-reference`: 479 lines

`src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component.scss`

- Current `11.1.x`: 108 lines
- T2 `t2-reference`: 481 lines

The file-size differences indicate additional source code in T2, but do not by themselves prove that the redesign is better.

### Findings

| Area | Difference identified | Potential benefit |
|---|---|---|
| Search | T2 adds clearer search and clearing controls | Easier task searching |
| Sorting | T2 updates the presentation and accessibility of sorting controls | Clearer task organisation |
| Completed tasks | Both versions can hide completed tasks, with different control presentation | Improved consistency |
| Status filter | T2 includes a dedicated task status filter | Easier filtering by status |
| Task rows | T2 adds clearer status and urgency information | Easier identification of important tasks |
| Deadline information | T2 includes more descriptive deadline-related indicators | Better task awareness |
| Empty states | T2 includes a "No matching tasks" message and filter-clearing options | Easier recovery from empty search results |
| Accessibility | T2 adds attributes such as `aria-label` and `aria-pressed`, plus focus styling | Potentially better keyboard and screen-reader support |
| Responsive layout | T2 adds styling for smaller screens | Improved mobile readability |

Both versions contain existing task functionality that must be preserved.

### Recommendations

**Port**

- Dedicated task status filtering
- Clear search and filter-reset controls
- More helpful empty-state messages
- Accessible control labels
- Keyboard-focus improvements

**Reason:** These changes could help students find tasks more easily and understand why no tasks are displayed.

**Rebuild**

- Adapt the T2 task-row structure, status badges and urgency information.

**Reason:** Clearer task information could improve usability, but existing task selection and navigation behaviour must remain intact.

**Drop**

- No specific functionality is recommended for removal.

### Priority

**Medium to High — provisional**

Task search, filtering and accessibility are important parts of the student experience.

### Evidence

Source-code screenshots:

- [Current Task Search](screenshots/task-search-11.1x.png)
- [T2 Task Search](screenshots/task-search-t2.png)
- [Current Status Filter Search](screenshots/task-status-filter-11.1x-no-match.png)
- [T2 Status Filter](screenshots/task-status-filter-t2-dropdown.png)
- [T2 Empty State](screenshots/task-search-t2-empty-state.png)
- [T2 Accessibility Evidence](screenshots/accessibility-t2-task-rows.png)

## 6. Overall Recommendations

| Page | Port | Rebuild or Adapt | Drop | Priority |
|---|---|---|---|---|
| Student Home | Loading states, navigation, accessibility | Unit card design | None identified | Medium–High |
| Student Dashboard | Theme styling, accessibility, responsive styles | Progress layout and grade controls | None identified | Medium |
| Student Task List | Filters, empty states, accessibility | Task rows and urgency indicators | None identified | Medium–High |

These priorities are suggested for discussion with the UI Lead and are subject to testing.

The recommended approach is to selectively adopt useful T2 improvements while preserving the current `11.1.x` functionality.

## 7. Testing Limitations

The review was completed using source-code comparisons and screenshots.

The following testing is still required:

1. Visual comparison of the running pages
2. Functional testing of navigation and interactive controls
3. Student account testing with suitable test data
4. Mobile and responsive layout testing
5. Keyboard and screen-reader accessibility testing
6. Compatibility checks with the current `11.1.x` branch

No runtime bugs are confirmed by this review.

Differences between the branches should be treated as improvement opportunities until they are verified.

## 8. Documentation and GitHub Workflow

Three initial review drafts were prepared for Student Home, Student Dashboard and Student Task List.

Following guidance from the UI Lead, the findings are being submitted through this documentation Pull Request instead of separate improvement Issues.

GitHub Issues should be reserved for confirmed bugs already present in `11.1.x`.

This documentation PR contains review findings and recommendations only. It does not implement UI changes.

## 9. Next Actions

- Review the findings with the UI Lead.
- Complete visual and functional testing where possible.
- Confirm which T2 improvements should be implemented.
- Check compatibility and preserve existing functionality.
- Prioritise approved improvements for future development work.

## 10. References

**T2 Page Redesign PR #545:**

https://github.com/thoth-tech/doubtfire-web/pull/545

**Team Doubtfire Web repository:**

https://github.com/ontrack-features-t3-2026/doubtfire-web

**Current branch:** `11.1.x`

**T2 reference branch:** `t2-reference`

## 11. Conclusion

The T2 Student Pages Redesign includes several potential improvements to OnTrack.

The Student Home redesign improves navigation, loading states and the organisation of unit information.

The Student Dashboard redesign introduces layout and styling changes that may improve consistency and readability.

The Student Task List redesign includes useful search, filtering, task information and accessibility enhancements.

I recommend selectively porting and adapting these improvements after the necessary testing.

**Final review status:** Source-code comparison and initial documentation completed for all three assigned pages. Visual and functional verification remain pending.
