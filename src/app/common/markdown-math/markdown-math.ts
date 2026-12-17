import DOMPurify from 'dompurify';
import * as marked from 'marked';

/** Renders TeX to HTML; `displayMode` is true for $$...$$ maths. */
export type MathRenderer = (tex: string, displayMode: boolean) => string;

export interface MarkdownMathResult {
  html: string;
  /** True when the text contains maths, i.e. KaTeX is needed to finish rendering it. */
  hasMath: boolean;
}

const MATH_ATTR = 'data-markdown-math';

// Delimiters are stricter than the notebook viewer's so that money in feedback stays as typed:
// - $$...$$ is display maths (may span lines, but not a blank line).
// - $...$ is inline maths only when there is no space just inside either $ and the closing $
//   is not followed by a digit, so "costs $5 and $10" and "$5-$10" stay plain text.
// - \$ is a literal dollar (handled by marked's escape rule).
const DISPLAY_BODY = String.raw`((?:[^\n]|\n(?![ \t]*\n))+?)`;
const BLOCK_MATH = new RegExp(String.raw`^ {0,3}\$\$${DISPLAY_BODY}\$\$[ \t]*(?:\n+|$)`);
const INLINE_MATH = new RegExp(
  String.raw`^(?:\$\$${DISPLAY_BODY}\$\$|\$(?![\s$])((?:\\[^\n]|[^\\$\n])+?)(?<!\s)\$(?!\d))`,
);

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (char) =>
    char === '&' ? '&amp;' : char === '<' ? '&lt;' : char === '>' ? '&gt;' : '&quot;',
  );
}

function mathExtension(
  level: 'block' | 'inline',
  pattern: RegExp,
): marked.TokenizerAndRendererExtension {
  const name = `${level}MarkdownMath`;
  return {
    name,
    level,
    start: level === 'inline' ? (src: string) => src.indexOf('$') : undefined,
    tokenizer(src: string) {
      const match = pattern.exec(src);
      if (!match) {
        return undefined;
      }
      const displayMode = match[1] !== undefined;
      return {type: name, raw: match[0], tex: displayMode ? match[1] : match[2], displayMode};
    },
    // KaTeX output is swapped in after sanitising, since DOMPurify would strip its markup.
    renderer: (token) =>
      `<span ${MATH_ATTR}="${token['displayMode'] ? 'display' : 'inline'}">${escapeHtml(token['tex'])}</span>`,
  };
}

// Same options as the `marked` pipe, on a separate instance so its global options are untouched.
const markdown = new marked.Marked({
  pedantic: false,
  gfm: true,
  breaks: true,
  extensions: [mathExtension('block', BLOCK_MATH), mathExtension('inline', INLINE_MATH)],
});

const SANITIZE_CONFIG = {
  FORBID_TAGS: [
    'style',
    'iframe',
    'object',
    'embed',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'svg',
    'math',
    'link',
    'base',
    'meta',
  ],
  FORBID_ATTR: ['style', 'srcset', 'formaction'],
  SANITIZE_NAMED_PROPS: true,
};

/**
 * Render markdown with $...$ and $$...$$ maths to sanitised HTML. Without `renderMath`, maths is
 * left as its original source text (e.g. while KaTeX loads); with it, each formula is rendered
 * and inserted after sanitising.
 */
export function renderMarkdownMath(source: string, renderMath?: MathRenderer): MarkdownMathResult {
  if (!source) {
    return {html: '', hasMath: false};
  }
  const html = markdown.parse(source.replaceAll(/\r\n|\r/g, '\n'), {async: false}) as string;
  const template = document.createElement('template');
  template.innerHTML = DOMPurify.sanitize(html, SANITIZE_CONFIG);

  const placeholders = template.content.querySelectorAll(`[${MATH_ATTR}]`);
  for (const placeholder of placeholders) {
    const tex = placeholder.textContent ?? '';
    const displayMode = placeholder.getAttribute(MATH_ATTR) === 'display';
    if (renderMath) {
      placeholder.outerHTML = renderMath(tex, displayMode);
    } else {
      const delimiter = displayMode ? '$$' : '$';
      placeholder.replaceWith(document.createTextNode(`${delimiter}${tex}${delimiter}`));
    }
  }
  return {html: template.innerHTML, hasMath: placeholders.length > 0};
}

let mathPromise: Promise<MathRenderer | undefined> | undefined;

// KaTeX's stylesheet is copied to assets/katex by angular.json; its fonts resolve next to it.
function loadStylesheet(): Promise<boolean> {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('assets/katex/katex.min.css', document.baseURI).href;
    const timeout = setTimeout(() => resolve(false), 10_000);
    link.onload = () => {
      clearTimeout(timeout);
      resolve(true);
    };
    link.onerror = () => {
      clearTimeout(timeout);
      link.remove();
      resolve(false);
    };
    document.head.append(link);
  });
}

/** Lazily load KaTeX and its stylesheet, once. Resolves to undefined if KaTeX can't load. */
export function loadMathRenderer(): Promise<MathRenderer | undefined> {
  mathPromise ??= Promise.all([import('./katex-render'), loadStylesheet()])
    .then(([{renderTex}, styled]): MathRenderer => {
      // Without KaTeX's stylesheet, fall back to the browser's native MathML rendering.
      const output = styled ? 'htmlAndMathml' : 'mathml';
      return (tex, displayMode) => renderTex(tex, displayMode, output);
    })
    .catch(() => {
      mathPromise = undefined;
      return undefined;
    });
  return mathPromise;
}
