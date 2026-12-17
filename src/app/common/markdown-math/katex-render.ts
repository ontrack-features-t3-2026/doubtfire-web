import katex from 'katex';

// Shared KaTeX rendering for the notebook viewer and markdown comments. This module imports
// KaTeX itself, so callers should load it with a dynamic import() to keep KaTeX out of the
// main bundle.

export type KatexOutput = 'htmlAndMathml' | 'mathml';

const MAX_TEX_LENGTH = 8192;

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

/**
 * Render TeX to HTML with options that are safe for untrusted input: no \href/\url etc.,
 * bounded sizes and macro expansion, and errors shown inline instead of thrown. Very long
 * input, or anything KaTeX still throws on, falls back to the TeX source in a <code> element.
 */
export function renderTex(tex: string, displayMode: boolean, output: KatexOutput): string {
  if (tex.length > MAX_TEX_LENGTH) {
    return `<code>${escapeHtml(tex)}</code>`;
  }
  try {
    return katex.renderToString(tex, {
      displayMode,
      output,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      maxSize: 20,
      maxExpand: 1000,
    });
  } catch {
    return `<code>${escapeHtml(tex)}</code>`;
  }
}
