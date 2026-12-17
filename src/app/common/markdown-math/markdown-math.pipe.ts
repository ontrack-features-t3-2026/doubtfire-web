import {Pipe, PipeTransform, inject} from '@angular/core';
import {DomSanitizer, SafeHtml} from '@angular/platform-browser';
import {Observable, from, map, of, startWith} from 'rxjs';
import {loadMathRenderer, renderMarkdownMath} from './markdown-math';

/**
 * Markdown with $...$ and $$...$$ maths, for use with the async pipe:
 * `[innerHTML]="text | markdownMath | async"`.
 *
 * The HTML is sanitised with DOMPurify before KaTeX output is inserted, so it is marked as
 * trusted (Angular's own sanitiser would strip KaTeX markup). KaTeX is only loaded when the
 * text contains maths; until then the maths shows as typed.
 */
@Pipe({
  name: 'markdownMath',
  standalone: false,
})
export class MarkdownMathPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(value: string | null | undefined): Observable<SafeHtml> {
    const plain = renderMarkdownMath(value ?? '');
    if (!plain.hasMath) {
      return of(this.trust(plain.html));
    }
    return from(loadMathRenderer()).pipe(
      map((renderMath) =>
        this.trust(renderMath ? renderMarkdownMath(value, renderMath).html : plain.html),
      ),
      startWith(this.trust(plain.html)),
    );
  }

  private trust(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
