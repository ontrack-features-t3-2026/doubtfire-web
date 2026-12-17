# Spike: annotating submitted PDFs (backlog 8.11 to 8.13)

**Branch:** `experiment/pdf-annotation-spike` (from `11.1.x` at `da88a7513`). Spike only: not for merging.
**Date:** 13 Dec 2026
**Question:** can OnTrack let tutors put pins, highlights and comments on a submitted PDF, store them in our own database, and show them again later, using an open-source viewer?

**Answer: yes.** `ngx-extended-pdf-viewer` handles it. Use it for 8.12 and 8.13, and store annotations as JSON in the API (8.11), not inside the PDF.

## How to run it

1. Check out this branch in `doubtfire-web` and run `npm install` (inside the dev container too, because it has its own `node_modules`).
2. Restart `ng serve`, because `angular.json` changed.
3. Sign in, then open <http://localhost:4200/spike/pdf-annotations>.

The page opens a sample submission (`src/assets/spike/sample-submission.pdf`, copied from the API's `test_files/submissions/1.2P.pdf`). "Open a PDF" loads any local file. "Save" writes the JSON to `localStorage` to stand in for the API.

## What was built

| File | What it is |
| --- | --- |
| `src/app/spikes/pdf-annotation/*` | A standalone test page: the viewer, a pin tool, a list of annotations with comment boxes, Save / Clear / Restore buttons and a log |
| `src/app/app.routes.ts` | A lazy route `spike/pdf-annotations`, so the viewer is not in the main bundle |
| `angular.json` | Copies the viewer's assets (pdf.js worker, fonts, icons) into `/assets/` |
| `package.json` | `ngx-extended-pdf-viewer` **32.1.4** (pdf.js 6.5, Apache-2.0) |

## Results

| Test | Result |
| --- | --- |
| Installs on Angular 22, builds with no errors | Pass. The spike page is its own lazy chunk (33 kB of our code) |
| Opens an OnTrack submission PDF | Pass. 3 pages, renders straight away |
| Pin tool (our own overlay): click a page, pin appears at that point | Pass |
| Pin stays on the same words after zooming | Pass (tested at automatic zoom and 70%) |
| Built-in highlight tool on text | Pass. The spike catches the `added` event with the page and position |
| Save, clear the screen, restore from JSON | Pass. Pin and highlight return in the same place with their comments, no duplicates |
| Full page reload, then restore | Pass |
| Restore onto a page that has not been drawn yet (page 3) | Pass. It waits for that page's editor layer, then the highlight appears |
| Our PDF-point maths matches pdf.js | Pass. Both gave `[132.69, 629.06, 314.19, 654.4]` for the same highlight |
| Console errors | None |

## What we learned

1. **Store annotations in our database, not in the PDF.** The viewer gives each highlight as JSON (`getSerializedAnnotations()`), and `addEditorAnnotation()` puts it back. A stable `customId` survives the round trip, so it can be our database id. The original PDF is never changed.
2. **Store positions as fractions of the page (0 to 1).** These do not change with zoom or screen size. Also store the PDF-point rectangle: we will need it later to export a PDF with the marks on it.
3. **Pins need our own overlay. Highlights and drawings can use the viewer's tools.** pdf.js redraws a page's DOM on every zoom, so pins are drawn again on each `pageRendered` event. That worked without flicker.
4. **The student view must restore page by page.** Annotations for pages not drawn yet must wait for `(annotationEditorLayerRendered)`. The spike does this and it works.
5. **Size:** 2 annotations came to about 1.8 kB of JSON. Highlights carry the pdf.js editor data (colour, outlines, quad points). About 1 kB per highlight is fine for a JSON column.

## Risks and open points for the real build

- **Screenshots in submissions have no text.** Many OnTrack PDFs are code screenshots or images (page 3 of the sample is one). The text highlight tool needs selectable text, so tutors will need pins, boxes or freehand drawing on those pages. 8.12 should include a rectangle or box tool.
- **Large PDFs were not tested.** The sample has 3 pages. Before 8.13, try a 50+ page portfolio.
- **`quadPoints` saves as an object, not an array** (`{"0":…, "1":…}`). Restore still worked, but the API should store the editor payload as-is and not validate it as an array.
- **Rotation:** the pin maths assumes pages are not rotated. Use `normalizedPageRect` from the viewer, or handle rotation in the real code.
- **Lockfile:** `npm install` on macOS dropped three optional `@emnapi/*` entries from `package-lock.json`. In the real PR, regenerate the lockfile in the dev container (Linux) so other platforms are not affected.
- **Accessibility:** pins are buttons with labels, and the side list is the keyboard and screen-reader route. The built-in pdf.js editors were not checked with a screen reader yet (part of 8.13).
- **The old viewer stays for now.** `f-pdf-viewer` still uses `ng2-pdf-viewer` with pdf.js 3.11, which has a known security bug (CVE-2024-4367) in versions before 4.2.67. Moving every PDF view to the new viewer would fix it, and could be its own task.

## Suggested data shape for 8.11

```json
{
  "id": "uuid",
  "task_id": 123,
  "submission_pdf": "the final PDF this belongs to (changes on resubmission)",
  "author_id": 45,
  "kind": "pin | highlight | box | ink",
  "page": 1,
  "rect": {"x": 0.223, "y": 0.223, "width": 0.305, "height": 0.030},
  "pdf_rect": [132.69, 629.06, 314.19, 654.4],
  "editor": { "...pdf.js serialized editor, only for highlight/ink..." },
  "comment_id": 678
}
```
