# Maths in comments

Text comments in the task chat can include maths, written in LaTeX between
dollar signs. It shows as formulas, using the same KaTeX setup as the notebook
viewer. Upstream issue: doubtfire-lms/doubtfire-web#186.

- **Inline:** `$x^2 + 1$` shows inside the sentence.
- **Display:** `$$\frac{a}{b}$$` shows on its own line. Wide formulas scroll
  sideways inside the comment bubble.
- **Money is safe:** `costs $5 and $10` stays as typed. A single `$...$` only
  counts as maths when there is no space just inside either `$` and the closing
  `$` is not followed by a digit.
- **Literal dollar:** type `\$` to always get a plain `$`.
- **Mistakes:** invalid LaTeX shows in red instead of breaking the comment.

Comments are stored as typed, so there is no API change. Only text comments in
the task chat use this for now; other markdown in the app is unchanged.

## How it works

- `src/app/common/markdown-math/markdown-math.ts` runs `marked` (same options as
  the `marked` pipe) with a `$`/`$$` extension, sanitises the HTML with
  DOMPurify, then swaps KaTeX output into the maths placeholders.
- KaTeX and its stylesheet (`assets/katex/katex.min.css`) are only loaded the
  first time a comment actually contains maths. Until then the maths shows as
  typed.
- `markdownMath` pipe (`markdown-math.pipe.ts`) returns an observable, used as
  `[innerHTML]="comment.text | markdownMath | async"`.
- `katex-render.ts` holds the KaTeX options (no `\href`, size and macro limits,
  errors shown inline). The notebook viewer uses it too.

## Screenshots

To be added after a check in the local dev environment.
