# UI-04: Mobile responsiveness and accessibility review

|                 |                                                      |
| --------------- | ---------------------------------------------------- |
| Planner card    | UI-04 — Review Mobile Responsiveness & Accessibility |
| Area            | 5 — UI and redesign (Mobile & Accessibility)         |
| Reviewed on     | `11.1.x` — web `ce0f2b245`, api `de085e41`           |
| T2 code read on | `t2-reference` (read-only)                           |
| Dates           | 29 Nov – 3 Dec 2026                                  |

## 1. Overview

**Scope (from the card):**

- **Profile form:** `/edit_profile` and the first-sign-in `/welcome` (both use `f-edit-profile-form`).
- **Task detail tabs:** the student task view (Task Details / Task Sheet / Your Submission) and the staff task view (Submission / Task Sheet / Similarities / History / Staff Notes).
- **Unit switcher and related navigation:** the header unit menu, the header buttons, the task list, and the admin menu.

**How it was tested:**

|             |                                                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Real phones | iPhone 17 Pro, Safari (402 × 714 CSS px); Pixel 11 Pro, Chrome (426 × 804 CSS px). Both portrait and landscape                                               |
| Desktop     | Safari, Chrome and Firefox on macOS, at 100% and real 200% browser zoom, keyboard only                                                                       |
| Emulation   | Chromium at 390, 402, 426, 640 × 400 (a 1280 × 800 window at 200%), 768 and 874 × 402, with overflow measured in the page (`scrollWidth`, element positions) |
| Roles       | `student_1`, `atutor`, `aconvenor`, `aadmin` (seed data)                                                                                                     |
| T2 fixes    | #195, #198 and #200 applied as temporary local edits on top of `11.1.x`, then re-tested on the phones (before / after). Not committed                        |

Phones reached the dev server over the local network (`http://<mac-ip>:4200`). That's an insecure browser context (only HTTPS and `localhost` count as secure), which matters for F12.

## 2. T2 references

| T2 PR                                                                                 | What it changed                                                                                                       | Files                                                                         |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| T2 org web [#195](https://github.com/ontrack-features-t2-2026/doubtfire-web/pull/195) | Profile form: `justify-center` → `justify-start`                                                                      | `common/edit-profile-form/edit-profile-form.component.html`                   |
| T2 org web [#198](https://github.com/ontrack-features-t2-2026/doubtfire-web/pull/198) | Task sub-tabs: `justify-content: flex-start`, `margin: 0`                                                             | `.../task-dashboard/task-dashboard.component.scss`                            |
| T2 org web [#200](https://github.com/ontrack-features-t2-2026/doubtfire-web/pull/200) | Unit menu width capped to `calc(100vw - 16px)`; menu focus ring inset                                                 | `common/header/unit-dropdown/unit-dropdown.component.scss`, `src/styles.scss` |
| thoth-tech web [#543](https://github.com/thoth-tech/doubtfire-web/pull/543)           | Accessibility: 4 template lint rules, axe-core test helper, task list and tab accessibility specs, staff inbox labels | 79 files                                                                      |
| thoth-tech web [#537](https://github.com/thoth-tech/doubtfire-web/pull/537) (related) | Phone layout for the project dashboard; task list rows as real buttons                                                | `project-dashboard.component.html`, `unit-task-list.component.html`           |

#195, #198 and #200 were merged into T2's `theme/status-and-globals` branch, never into `11.0.x`.

## 3. Current implementation on 11.1.x

| Component         | What `11.1.x` has                                                                                                                                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile form      | FlexLayout is still installed. First/Second Name sit side by side (`fxLayout="row"`, `fxFlex="48"`, `edit-profile-form.component.html:42-53`). The page wrapper centres the form (`account/edit-profile/edit-profile.component.html:1-3`) |
| Project dashboard | The task list is a fixed `taskListExpandedWidth = 400` px (`project-dashboard.component.ts:68`). There's no phone layout                                                                                                                  |
| Task tabs         | Student `task-dashboard.component.scss:13-31` and staff `inbox-dashboard.component.scss:1-18` both override Material's tab header (`overflow-x: auto`, `overflow: visible`, `width: max-content`)                                         |
| Unit switcher     | Once a unit is selected, the trigger is `<f-unit-code [matMenuTriggerFor]>` (`unit-dropdown.component.html:3-13`). The menu is a fixed `400px !important` (`unit-dropdown.component.scss:4-6`)                                            |
| Task list rows    | `<mat-list-item (click)>` (`unit-task-list.component.html:189-198`)                                                                                                                                                                       |
| Header            | The admin button has `fxShow.lt-sm="false"` (`header.component.html:58-68`). The QR button has no label (`:54-56`)                                                                                                                        |
| Avatar            | `common/user-icon` draws an `<svg>` with d3. Its size is only set after `await crypto.subtle.digest()` (`user-icon.component.ts`)                                                                                                         |
| Focus styles      | `src/styles.scss` has no `:focus-visible` rules                                                                                                                                                                                           |
| Lint              | The 4 template accessibility rules are `off` (`eslint.config.js:128-131`)                                                                                                                                                                 |

## 4. Findings

✅ confirmed on that device · ❌ didn't reproduce · E = emulation or desktop only

| #   | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                               | iPhone | Pixel            | Desktop   | Severity                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------- | --------- | ----------------------- |
| F1  | **Profile form is wider than a phone.** It needs about 424 px. At 402 it spills past both edges (−11…413), and the part off the left can't be scrolled to. Cause: the First/Second Name row never wraps                                                                                                                                                                                                                                               | ✅     | ✅               | E         | Wrong but usable        |
| F2  | **T2 #195 alone doesn't fix F1.** iPhone: no change. Pixel: the clipping moves from the left to the right. The outer wrapper still centres the over-wide form                                                                                                                                                                                                                                                                                         | ✅     | ✅               | E         | —                       |
| F3  | **Task details are hidden on phones in portrait**, for students and staff. The 400 px list takes the whole screen, and the details get 0–8 px. Phones then zoom the page out, and iOS reopens it **zoomed in** after rotating                                                                                                                                                                                                                         | ✅     | ✅               | E         | **Blocks use**          |
| F4  | **The last task tabs are hidden.** The `›` arrow sits outside the visible strip, so you only see it after scrolling to the end. Students lose "Your Submission" in iPhone landscape. **Staff lose "History" and "Staff Notes"** at 874 × 402. The ⋮ actions button was mistaken for "more tabs"                                                                                                                                                       | ✅     | ❌ (wide enough) | E         | Wrong but usable        |
| F5  | **T2 #198 adds nothing.** On iOS the strip swipes and "Your Submission" can be reached with or without it                                                                                                                                                                                                                                                                                                                                             | ✅     | —                | E         | —                       |
| F6  | **Keyboard focus moves to a hidden tab without scrolling it into view** (WCAG 2.4.11)                                                                                                                                                                                                                                                                                                                                                                 | —      | —                | E         | Wrong but usable        |
| F7  | **Unit menu is fixed at 400 px.** It's clipped on screens narrower than about 416 px (26 px cut at 390). It fits on the two test phones. **T2 #200 fixes it** (374 px at 390)                                                                                                                                                                                                                                                                         | ❌     | ❌               | E         | Wrong but usable        |
| F8  | **The unit switcher can't be reached by keyboard** once a unit is selected: `tabIndex -1`, no role. Its name reads "COS10001 arrow_drop_down"                                                                                                                                                                                                                                                                                                         | —      | —                | E         | **Blocks keyboard use** |
| F9  | **Weak focus highlight in menus**: only a 10 % grey background, no outline. Seen in Safari, Chrome and Firefox                                                                                                                                                                                                                                                                                                                                        | —      | —                | ✅ ×3     | Wrong but usable        |
| F10 | **Task list rows can't be reached by keyboard.** Tab goes from the filters straight to "Create Portfolio"                                                                                                                                                                                                                                                                                                                                             | —      | —                | ✅ Chrome | **Blocks keyboard use** |
| F11 | **Admin menu hidden in portrait.** The shield button only shows at 600 px and wider, so admins can't reach Manage Units on a phone in portrait                                                                                                                                                                                                                                                                                                        | ✅     | ✅               | —         | Wrong but usable        |
| F12 | **The avatar has no size of its own.** If drawing fails, its empty `<svg>` defaults to **300 × 150 px**. That invisible box **covers the bell and QR buttons** (taps open the profile menu instead), pushes name headings off-screen, and squashes the staff inbox rows. It fails in an insecure browser context, where `crypto.subtle` is unavailable: plain HTTP on any host other than `localhost`, such as a phone opening `http://<mac-ip>:4200` | ✅     | ✅               | E         | Wrong but usable*       |
| F13 | **Unit tables overflow, and their headers draw over each other when scrolled** ("View all your units", Manage Units). Related navigation, outside the 3 core components                                                                                                                                                                                                                                                                               | ✅     | —                | —         | Wrong but usable        |
| F14 | **Unclear button names**: the QR button is announced as "qr_code_scanner" and the avatar button only by its initials                                                                                                                                                                                                                                                                                                                                  | —      | —                | E         | Wrong but usable        |
| F15 | **200 % zoom.** Fine on a large screen (task view at about 945 CSS px). In a 1280 × 800 window (640 × 400 at 200 %) the 400 px list leaves a 237 px detail column with one tab visible                                                                                                                                                                                                                                                                | —      | —                | ✅ / E    | Wrong but usable        |

\* F12 only shows in an insecure browser context: plain HTTP on a host other than `localhost`, such as testing from a phone over the local network. HTTPS and `localhost` are secure contexts, so `crypto.subtle` exists there. Real OnTrack uses HTTPS, so users are unlikely to see it, but it's a small hardening fix. **F12 also inflated several phone results** (profile headings, staff inbox rows); those were re-measured on `localhost`.

## 5. Evidence

All screenshots use seed data only.

| #   | Screenshot                                                        | Shows                                                     |
| --- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | ![](screenshots/01-profile-390-emulated-clipped.jpg)              | F1: profile at 390 px, cut off on both sides              |
| 2   | ![](screenshots/02-profile-iphone-clipped-left.jpg)               | F1: iPhone, labels cut on the left ("sername")            |
| 3   | ![](screenshots/03-profile-pixel-with-t2-195.jpg)                 | F2: Pixel with #195; left fixed, right side now cut       |
| 4   | ![](screenshots/04-task-iphone-portrait-list-only.jpg)            | F3: task P1.1 selected; only the list shows               |
| 5   | ![](screenshots/05-task-iphone-landscape-opens-zoomed-in.jpg)     | F3: iPhone landscape opens zoomed in                      |
| 6   | ![](screenshots/06-task-iphone-landscape-swipe-to-submission.jpg) | F4/F5: swiping reaches "Your Submission" without #198     |
| 7   | ![](screenshots/07-staff-tabs-874x402-hidden.jpg)                 | F4: staff tabs, "History" and "Staff Notes" hidden        |
| 8   | ![](screenshots/08-unit-menu-390-clipped.jpg)                     | F7: unit menu wider than a 390 px screen                  |
| 9   | ![](screenshots/09-unit-menu-390-with-t2-200.jpg)                 | F7: with T2 #200, it fits                                 |
| 10  | ![](screenshots/10-unit-menu-focus-safari.jpg)                    | F9: faint keyboard highlight (Safari)                     |
| 11  | ![](screenshots/11-tab-skips-task-rows-chrome.jpg)                | F10: Tab lands on "Create Portfolio", skipping every task |
| 12  | ![](screenshots/12-header-tap-opens-profile-menu.jpg)             | F12: tapping the bell opens the profile menu              |
| 13  | ![](screenshots/13-admin-portrait-no-admin-menu.jpg)              | F11: admin in portrait, no admin button                   |
| 14  | ![](screenshots/14-admin-landscape-admin-menu.jpg)                | F11: the admin menu only appears in landscape             |
| 15  | ![](screenshots/15-units-table-overlap-iphone.jpg)                | F13: table headers drawn over each other                  |

Key measurements:

```text
/edit_profile          @390  form -17..407            @402  -11..413            @426  0..426 (just fits)
  + T2 #195            @390  -17..407 (no change)
task 1.1P              @390  details x=403 w=8, tabs x=407 w=0, page 440 wide
student tabs           @768  strip 407..697; "Your Submission" 692..851; "›" at 851..887 (outside)
staff tabs             @874x402  strip 373..802; History 774-869, Staff Notes 869-992 hidden; "›" 992-1028
unit menu              @390  16..416 (400)  -> with T2 #200: 16..390 (374)
unit menu, long names  @1280 T2 #200 (width:auto) grows to 403; fixed min(400px, 100vw - 16px) stays 400
                       @390  both 374. Student names wrap (no nowrap), tutor names truncate at 220 px
avatar svg (http://<ip>)     300x150 at x=258; bell centre (304,43) and QR centre (352,43) hit the avatar button
Tab order (Chrome, task view)  ... Search Tasks > Task list filters > Create Portfolio   (no task rows)
#543 lint rules on 11.1.x      81 messages in 19 templates (none for F8/F10)
```

The raw measurement log and every phone screenshot are kept by the author and can be shared on request.

## 6. Recommendations

| Item                                            | Decision                                        | Why                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **T2 #200: unit menu width**                    | **Port**                                        | Fixes phones (F7), but T2's `width: auto` lifts the 400 px cap on desktop (403 px with a very long unit name). Port the cap as a fixed width instead: `min(400px, calc(100vw - 16px))` for `width`, `min-width` and `max-width` in `unit-dropdown.component.scss`. Desktop stays 400 px. Opened as [web PR 9](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/9) |
| **T2 #200: inset menu focus ring**              | **Rebuild** with a global focus style           | Only useful once `11.1.x` has a visible `:focus-visible` ring (F9). Agree the style with UI-01 (Theme & Shared UI)                                                                                                                                                                                                                                                              |
| **T2 #195: profile form**                       | **Rebuild**                                     | The T2 change doesn't fix the overflow (F2). Stack First/Second Name below `sm` (Tailwind `flex-col sm:flex-row`, replacing `fxLayout`), add `min-w-0` to the wrapper, and add a small side gutter                                                                                                                                                                              |
| **T2 #198: task tabs**                          | **Drop**                                        | No effect on `11.1.x` (F5). Instead remove the `::ng-deep` overflow overrides in **both** `task-dashboard.component.scss` and `inbox-dashboard.component.scss`, so Material's arrows stay visible and focus scrolls into view (F4, F6)                                                                                                                                          |
| **Task rows as buttons** (#537 + #543 spec)     | **Port**                                        | Fixes F10 with T2's existing `unit-task-list.accessibility.spec.ts`. UI-02 (student pages, web #3) also recommends porting T2's task-list accessibility (`aria-pressed`, focus styling), so coordinate who opens the PR                                                                                                                                                         |
| **Unit switcher keyboard access**               | **Rebuild** (new on 11.1.x)                     | Make the trigger a `<button>` (or give `f-unit-code` `role="button"`, `tabindex="0"` and Enter/Space handling), with an `aria-label` such as "Switch unit, current COS10001" and `aria-hidden` on the icon (F8)                                                                                                                                                                 |
| **Avatar size and fallback**                    | **Rebuild** (new)                               | Give the `<svg>` its `size` in the template, and catch the hash error so it draws initials without Gravatar (F12)                                                                                                                                                                                                                                                               |
| **Admin button on phones**                      | **Rebuild**                                     | Show it at every width, or move admin links into the avatar menu below `sm` (F11)                                                                                                                                                                                                                                                                                               |
| **Header button names**                         | **Rebuild** (small)                             | `aria-label` "Show my QR code" and "Account menu"; `aria-hidden` on the icons (F14)                                                                                                                                                                                                                                                                                             |
| **Phone layout for task views**                 | **Rebuild on 11.1.x**, using T2 #537 as a guide | The biggest phone problem (F3, F15). As a first step, collapse the list automatically below about 640 px and show the details full width. Agree it with the Student Pages and Staff Pages owners                                                                                                                                                                                |
| **#543: lint rules**                            | **Port**, fixing in small PRs                   | Catches 81 problems in 19 templates on `11.1.x`, but not F8/F10. Turn on one rule per PR so CI stays green (see the rollout below). Needs the rendered checks too                                                                                                                                                                                                               |
| **#543: axe-core test helper**                  | **Port**                                        | `common/testing/accessibility.ts` plus the `axe-core` dev dependency. Needed for the specs above                                                                                                                                                                                                                                                                                |
| **#543: staff inbox labels and status regions** | **Rebuild**                                     | Upstream rewrote `staff-task-list` (+222/−123 since 11.0.x), so the T2 markup won't apply                                                                                                                                                                                                                                                                                       |
| **Units tables**                                | **Hand over** to Staff Pages / Student Pages    | Outside the three core components (F13)                                                                                                                                                                                                                                                                                                                                         |

**Suggested code PR order** (each small and from `11.1.x`):

1. Unit menu width (port #200): [web PR 9](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/9).
2. Avatar size and fallback: [web PR 10](https://github.com/ontrack-features-t3-2026/doubtfire-web/pull/10).
3. Task rows as buttons with the spec and the axe helper.
4. Unit switcher keyboard access and header names.
5. Tab strip overflow (both files).
6. Profile name stacking.
7. Admin button on phones.
8. Focus style, with UI-01.
9. Phone layout for task views (larger, after agreement).

**Lint rule rollout.** The four #543 rules are `off` today (`eslint.config.js:128-131`). Turning them on finds 81 messages in 19 templates:

| Step | Rule                                                            | Messages | Templates |
| ---- | --------------------------------------------------------------- | -------- | --------- |
| 1    | `label-has-associated-control`                                  | 11       | 4         |
| 2    | `click-events-have-key-events` and `interactive-supports-focus` | 14 + 16  | 12 + 14   |
| 3    | `mouse-events-have-key-events`                                  | 40       | 8         |

- `npm run lint` uses `--max-warnings 0`, so switching a rule to `warn` would fail CI just like `error`. Each PR should switch **one rule** (or the pair in step 2) from `off` to `error` **and** fix all of its messages in the same PR, so CI passes at every step.
- Step 2's rules both flag clickable elements that aren't buttons. Turning them into real `<button>`s usually fixes both at once. Split the pair if the PR gets too big.
- If a rule's PR is still too big, turn it on for the folders that are already fixed (an ESLint `files` override) and widen it in later PRs. Avoid inline `eslint-disable` comments.
- The most messages are in `task-comments-viewer` (12), `tutor-discussion` (10) and `staff-task-list` (8). Agree these with the Student Pages and Staff Pages owners before changing them.

## 7. Limitations

- **iPad (tablet) not tested on a device.** The 768 px checks are emulation only.
- **Safari and Firefox were only checked on the home page.** The checks inside a unit (Tab order, 200 % zoom on the task view) were run in Chrome only.
- **Phones used plain HTTP**, which triggered F12. Results it affected were re-measured on `localhost`, but a real-device pass over HTTPS hasn't been done.
- **No screen reader** (VoiceOver or TalkBack). Names and roles were read from the DOM, not listened to.
- **F6** (focus moving to a hidden tab) was measured with synthetic key events in Chromium, not confirmed with a real keyboard on a device.
- **Staff task tabs weren't opened on the phones.** F12 made the inbox unreadable there, so the staff tab results come from emulation at phone sizes.
- **No dark mode on `11.1.x`**, so dark-mode behaviour can't be judged until the theme work lands.
- **Local setup:** loading seed data on `11.1.x` needs the B-01 workaround in `doubtfire-api/app/models/unit.rb:2808` (team guide TROUBLESHOOTING). It was applied locally only, not committed.
