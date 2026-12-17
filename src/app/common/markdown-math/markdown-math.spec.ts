import {describe, expect, it} from 'vitest';
import {SecurityContext} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {DomSanitizer} from '@angular/platform-browser';
import {firstValueFrom, toArray} from 'rxjs';
import {renderTex} from './katex-render';
import {MathRenderer, renderMarkdownMath} from './markdown-math';
import {MarkdownMathPipe} from './markdown-math.pipe';

const katexRenderer: MathRenderer = (tex, displayMode) =>
  renderTex(tex, displayMode, 'htmlAndMathml');

function render(source: string): HTMLElement {
  const element = document.createElement('div');
  element.innerHTML = renderMarkdownMath(source, katexRenderer).html;
  return element;
}

function annotations(element: HTMLElement): string[] {
  return Array.from(element.querySelectorAll('annotation'), (node) => node.textContent ?? '');
}

describe('renderMarkdownMath', () => {
  it('renders inline maths with KaTeX', () => {
    const element = render('Area is $x^2$ units');
    expect(element.querySelector('p > .katex')).not.toBeNull();
    expect(element.querySelector('.katex-display')).toBeNull();
    expect(annotations(element)).toEqual(['x^2']);
    expect(element.textContent).toContain('Area is');
    expect(element.textContent).toContain('units');
  });

  it('renders display maths with KaTeX', () => {
    const element = render('$$\\frac{a}{b}$$');
    expect(element.querySelector('.katex-display')).not.toBeNull();
    expect(annotations(element)).toEqual(['\\frac{a}{b}']);
  });

  it('renders display maths within a paragraph and across lines', () => {
    const element = render('Then $$a +\nb$$ holds');
    expect(element.querySelector('.katex-display')).not.toBeNull();
    expect(annotations(element)).toEqual(['a +\nb']);
  });

  it.each([
    'It costs $5 and $10',
    'Between $5-$10',
    'Budget: $ 20 or $ 30',
    'Paid $5, owed $',
    'Prices $1.50 and $2.50 each',
    'From $x to $y',
  ])('keeps money as plain text: %s', (source) => {
    const result = renderMarkdownMath(source, katexRenderer);
    expect(result.hasMath).toBe(false);
    const element = render(source);
    expect(element.querySelector('.katex')).toBeNull();
    expect(element.textContent?.trim()).toBe(source);
  });

  it('keeps \\$ as a literal dollar', () => {
    const element = render('Use \\$x\\$ to write maths');
    expect(element.querySelector('.katex')).toBeNull();
    expect(element.textContent?.trim()).toBe('Use $x$ to write maths');
  });

  it('does not render maths inside code', () => {
    const element = render('Write `$x^2$` for $x^2$');
    expect(element.querySelector('code')?.textContent).toBe('$x^2$');
    expect(element.querySelectorAll('.katex')).toHaveLength(1);
  });

  it('does not throw on invalid TeX and shows the source', () => {
    let element!: HTMLElement;
    expect(() => (element = render('Bad $\\frac{a$ and $$\\begin{x}$$'))).not.toThrow();
    const errors = element.querySelectorAll('.katex-error');
    expect(errors).toHaveLength(2);
    expect(errors[0].textContent).toBe('\\frac{a');
  });

  it('falls back to <code> for very long TeX', () => {
    const element = render(`$${'x'.repeat(9000)}$`);
    expect(element.querySelector('.katex')).toBeNull();
    expect(element.querySelector('code')?.textContent).toHaveLength(9000);
  });

  it('shows maths as typed when no renderer is given', () => {
    const result = renderMarkdownMath('Area is $x^2$ and $$y$$');
    expect(result.hasMath).toBe(true);
    const element = document.createElement('div');
    element.innerHTML = result.html;
    expect(element.textContent?.trim()).toBe('Area is $x^2$ and $$y$$');
  });

  it.each([
    '<script>alert(1)</script>hi',
    '<img src="x" onerror="alert(1)">',
    '<a href="javascript:alert(1)">link</a>',
    '<div style="position:fixed" onclick="alert(1)">x</div>',
    '<iframe src="https://example.com"></iframe>',
  ])('neutralises injected HTML: %s', (source) => {
    const element = render(source);
    expect(element.querySelector('script, iframe, [onerror], [onclick], [style]')).toBeNull();
    expect(element.querySelector('a')?.getAttribute('href') ?? null).toBeNull();
  });

  it('neutralises HTML inside a formula', () => {
    const element = render('$<script>alert(1)</script>$ and $$<img src=x onerror=alert(1)>$$');
    expect(element.querySelector('script, img, [onerror]')).toBeNull();
    expect(element.querySelectorAll('.katex').length).toBeGreaterThan(0);
  });

  it('does not allow links from TeX', () => {
    const element = render('$\\href{javascript:alert(1)}{x}$ $\\url{https://example.com}$');
    expect(element.querySelector('a')).toBeNull();
  });

  it.each([
    {name: 'bold and italics', input: '**bold** and _it_', selector: 'strong + em'},
    {
      name: 'links',
      input: '[OnTrack](https://example.com)',
      selector: 'a[href="https://example.com/"], a[href="https://example.com"]',
    },
    {name: 'lists', input: '- one\n- two', selector: 'ul > li + li'},
    {name: 'fenced code', input: '```\nconst x = 1;\n```', selector: 'pre > code'},
    {name: 'line breaks', input: 'first\nsecond', selector: 'p > br'},
    {name: 'tables', input: '| x | y |\n| --- | --- |\n| 1 | 2 |', selector: 'table td'},
  ])('still renders normal markdown: $name', ({input, selector}) => {
    expect(render(input).querySelector(selector)).not.toBeNull();
  });

  it('returns empty HTML for empty text', () => {
    expect(renderMarkdownMath('')).toEqual({html: '', hasMath: false});
  });
});

describe('MarkdownMathPipe', () => {
  function pipe(): MarkdownMathPipe {
    return TestBed.runInInjectionContext(() => new MarkdownMathPipe());
  }

  function html(value: unknown): string {
    const sanitizer = TestBed.inject(DomSanitizer);
    // SafeHtml wraps the trusted string; read it back the way Angular does.
    return sanitizer.sanitize(SecurityContext.HTML, value as string) ?? '';
  }

  it('emits sanitised HTML once for text without maths', async () => {
    const values = await firstValueFrom(pipe().transform('It costs $5 and $10').pipe(toArray()));
    expect(values).toHaveLength(1);
    expect(html(values[0])).toBe('<p>It costs $5 and $10</p>\n');
  });

  it('handles null and undefined', async () => {
    expect(html(await firstValueFrom(pipe().transform(null)))).toBe('');
    expect(html(await firstValueFrom(pipe().transform(undefined)))).toBe('');
  });
});
