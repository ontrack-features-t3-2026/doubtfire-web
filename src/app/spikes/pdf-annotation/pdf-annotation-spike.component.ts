// SPIKE ONLY: not production code. See docs/spikes/pdf-annotation-spike.md.
//
// Tests whether ngx-extended-pdf-viewer can carry the "annotate submissions"
// feature (backlog 8.11-8.13):
//   1. Pins: our own overlay. Click a page, get a position that survives zoom.
//   2. Highlights and comments: the viewer's built-in pdf.js editors.
//   3. Save everything as JSON (what the API would store) and restore it
//      onto a freshly loaded PDF, without writing anything into the PDF.
import {Component, NgZone, OnDestroy, signal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {
  AnnotationEditorEvent,
  AnnotationEditorLayerRenderedEvent,
  EditorAnnotation,
  NgxExtendedPdfViewerModule,
  NgxExtendedPdfViewerService,
  PageRenderedEvent,
  PdfLoadedEvent,
} from 'ngx-extended-pdf-viewer';

/** What one stored annotation would look like in the OnTrack API (8.11). */
export interface SpikeAnnotation {
  /** Stable id we own (becomes the DB primary key / customId in the viewer). */
  id: string;
  kind: 'pin' | 'highlight' | 'comment' | 'other';
  /** 1-based page number. */
  page: number;
  /** Position as fractions of the page (0..1, top-left origin). Zoom-independent. */
  rect: {x: number; y: number; width: number; height: number};
  /** Same position in PDF points (bottom-left origin), for server-side export later. */
  pdfRect: [number, number, number, number];
  comment: string;
  /** For viewer-drawn annotations: the serialized pdf.js editor, needed to redraw it. */
  editor?: EditorAnnotation;
  /** Temporary pdf.js editor id, only valid in this session. Never stored. */
  sessionEditorId?: string;
}

const STORAGE_KEY = 'spike.pdfAnnotations';

@Component({
  selector: 'f-pdf-annotation-spike',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxExtendedPdfViewerModule],
  templateUrl: './pdf-annotation-spike.component.html',
  styleUrls: ['./pdf-annotation-spike.component.scss'],
})
export class PdfAnnotationSpikeComponent implements OnDestroy {
  src = signal<string | Blob>('assets/spike/sample-submission.pdf');
  pinMode = signal(false);
  annotations = signal<SpikeAnnotation[]>([]);
  savedJson = signal<string>(localStorage.getItem(STORAGE_KEY) ?? '');
  log = signal<string[]>([]);
  loadMs = signal<number | null>(null);
  pageCount = signal<number | null>(null);

  private loadStarted = 0;
  private pageDivs = new Map<number, HTMLElement>();
  private pageViews = new Map<number, any>();
  /** Saved viewer annotations waiting for their page's editor layer to exist. */
  private pendingRestore = new Map<number, EditorAnnotation[]>();
  private objectUrl?: string;

  constructor(
    private pdfService: NgxExtendedPdfViewerService,
    private zone: NgZone,
  ) {}

  ngOnDestroy(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
  }

  // ---- Loading -----------------------------------------------------------

  onFileChosen(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = URL.createObjectURL(file);
    this.resetForNewPdf();
    this.src.set(this.objectUrl);
    this.addLog(`Opening ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`);
  }

  onLoadingStarts(): void {
    this.loadStarted = performance.now();
  }

  onPdfLoaded(event: PdfLoadedEvent): void {
    const ms = Math.round(performance.now() - this.loadStarted);
    this.loadMs.set(ms);
    this.pageCount.set(event.pagesCount);
    this.addLog(`Loaded ${event.pagesCount} pages in ${ms} ms`);
  }

  private resetForNewPdf(): void {
    this.annotations.set([]);
    this.pageDivs.clear();
    this.pageViews.clear();
    this.pendingRestore.clear();
    this.loadMs.set(null);
    this.pageCount.set(null);
  }

  // ---- 1. Pins: our own overlay -----------------------------------------

  /** pdf.js clears a page's DOM on every zoom/re-render, so pins are re-drawn here. */
  onPageRendered(event: PageRenderedEvent): void {
    const view: any = event.source;
    const div: HTMLElement = view.div;
    this.pageViews.set(event.pageNumber, view);
    if (this.pageDivs.get(event.pageNumber) !== div) {
      this.pageDivs.set(event.pageNumber, div);
      div.addEventListener('click', (e) => this.zone.run(() => this.onPageClick(e, event.pageNumber)));
    }
    this.drawPins(event.pageNumber);
  }

  private onPageClick(e: MouseEvent, page: number): void {
    if (!this.pinMode()) return;
    const div = this.pageDivs.get(page);
    if (!div) return;
    const box = div.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    const pin: SpikeAnnotation = {
      id: crypto.randomUUID(),
      kind: 'pin',
      page,
      rect: {x, y, width: 0, height: 0},
      pdfRect: this.toPdfRect(page, {x, y, width: 0, height: 0}),
      comment: '',
    };
    this.annotations.update((list) => [...list, pin]);
    this.drawPins(page);
    this.addLog(`Pin on page ${page} at (${x.toFixed(3)}, ${y.toFixed(3)})`);
  }

  private drawPins(page: number): void {
    const div = this.pageDivs.get(page);
    if (!div) return;
    div.querySelectorAll('.spike-pin').forEach((el) => el.remove());
    this.annotations()
      .filter((a) => a.kind === 'pin' && a.page === page)
      .forEach((a, i) => {
        const el = document.createElement('button');
        el.className = 'spike-pin';
        el.type = 'button';
        el.textContent = String(this.pinNumber(a));
        el.title = a.comment || 'Pin (no comment yet)';
        el.setAttribute('aria-label', `Pin ${this.pinNumber(a)} on page ${page}: ${a.comment || 'no comment'}`);
        el.style.left = `${a.rect.x * 100}%`;
        el.style.top = `${a.rect.y * 100}%`;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.zone.run(() => this.focusAnnotation(a.id));
        });
        div.appendChild(el);
      });
  }

  pinNumber(a: SpikeAnnotation): number {
    return this.annotations().filter((x) => x.kind === 'pin').indexOf(a) + 1;
  }

  /** Fractions (top-left) -> PDF points (bottom-left), assuming an unrotated page. */
  private toPdfRect(page: number, r: SpikeAnnotation['rect']): [number, number, number, number] {
    const view = this.pageViews.get(page)?.pdfPage?.view as number[] | undefined;
    if (!view) return [0, 0, 0, 0];
    const [x0, y0, x1, y1] = view;
    const w = x1 - x0;
    const h = y1 - y0;
    const round = (n: number) => Math.round(n * 100) / 100;
    return [
      round(x0 + r.x * w),
      round(y1 - (r.y + r.height) * h),
      round(x0 + (r.x + r.width) * w),
      round(y1 - r.y * h),
    ];
  }

  // ---- 2. Built-in editors: highlight / comment / draw -------------------

  onEditorEvent(event: AnnotationEditorEvent): void {
    const tempId: string = event.source?.id ?? event.id;
    if (event.type === 'added') {
      const page = (event.source?.pageIndex ?? 0) + 1;
      const r = event.source?.normalizedPageRect ?? {x: 0, y: 0, width: 0, height: 0};
      const kind = this.kindFor(event.editorType);
      // Restored annotations fire "added" too: match them back by customId.
      const restored = this.annotations().find((a) => a.id === event.source?.customId);
      if (restored) {
        restored.sessionEditorId = tempId;
        return;
      }
      const ann: SpikeAnnotation = {
        id: crypto.randomUUID(),
        kind,
        page,
        rect: {x: r.x, y: r.y, width: r.width, height: r.height},
        pdfRect: this.toPdfRect(page, r),
        comment: '',
        sessionEditorId: tempId,
      };
      this.annotations.update((list) => [...list, ann]);
      this.addLog(`${event.editorType} added on page ${page}`);
    } else if (event.type === 'removed') {
      this.annotations.update((list) => list.filter((a) => a.sessionEditorId !== tempId));
      this.addLog(`${event.editorType} removed`);
    } else if (event.type === 'moved' || event.type === 'sizeChanged') {
      const ann = this.annotations().find((a) => a.sessionEditorId === tempId);
      const r = event.source?.normalizedPageRect;
      if (ann && r) {
        ann.rect = {x: r.x, y: r.y, width: r.width, height: r.height};
        ann.pdfRect = this.toPdfRect(ann.page, ann.rect);
        this.annotations.update((list) => [...list]);
      }
    } else if (event.type === 'commented') {
      this.addLog(`pdf.js comment attached: ${JSON.stringify(event.value)}`);
    }
  }

  private kindFor(editorType: string): SpikeAnnotation['kind'] {
    const t = (editorType || '').toLowerCase();
    if (t.includes('highlight')) return 'highlight';
    if (t.includes('comment') || t.includes('popup')) return 'comment';
    return 'other';
  }

  // ---- 3. Save / restore (what the API would do) -------------------------

  save(): void {
    const serialized = this.pdfService.getSerializedAnnotations() ?? [];
    const out = this.annotations().map((a) => {
      const {sessionEditorId, ...stored} = a;
      if (a.kind !== 'pin') {
        const editor = serialized.find((s: any) => s.id === sessionEditorId || s.customId === a.id);
        if (editor) {
          const {id: _tmp, ...rest} = editor as any;
          stored.editor = {...rest, customId: a.id};
        }
      }
      return stored;
    });
    const json = JSON.stringify(out, null, 2);
    localStorage.setItem(STORAGE_KEY, json);
    this.savedJson.set(json);
    this.addLog(`Saved ${out.length} annotations (${json.length} bytes of JSON)`);
  }

  /** Wipes everything on screen, then redraws from the saved JSON, as a student view would. */
  restore(): void {
    let stored: SpikeAnnotation[];
    try {
      stored = JSON.parse(this.savedJson() || '[]');
    } catch {
      this.addLog('Saved JSON is not valid');
      return;
    }
    this.pdfService.removeEditorAnnotations();
    this.annotations.set(stored);
    this.pageDivs.forEach((_div, page) => this.drawPins(page));

    this.pendingRestore.clear();
    stored
      .filter((a) => a.editor)
      .forEach((a) => {
        const list = this.pendingRestore.get(a.page) ?? [];
        list.push(a.editor);
        this.pendingRestore.set(a.page, list);
      });
    // Pages already on screen can take their annotations now; others wait for
    // their editor layer (see onEditorLayerRendered).
    const ready = [...this.pendingRestore.entries()].filter(([page]) => this.pageDivs.has(page));
    ready.forEach(([page, list]) => {
      this.pendingRestore.delete(page);
      this.pdfService.addEditorAnnotation(list);
    });
    this.addLog(`Restored ${stored.length} annotations (${this.pendingRestore.size} pages still waiting to render)`);
  }

  onEditorLayerRendered(event: AnnotationEditorLayerRenderedEvent): void {
    const list = this.pendingRestore.get(event.pageNumber);
    if (list) {
      this.pendingRestore.delete(event.pageNumber);
      this.pdfService.addEditorAnnotation(list);
    }
  }

  clearAll(): void {
    this.pdfService.removeEditorAnnotations();
    this.annotations.set([]);
    this.pageDivs.forEach((_d, page) => this.drawPins(page));
    this.addLog('Cleared everything on screen (saved JSON kept)');
  }

  // ---- Side list ---------------------------------------------------------

  updateComment(a: SpikeAnnotation, text: string): void {
    a.comment = text;
    if (a.kind === 'pin') this.drawPins(a.page);
  }

  remove(a: SpikeAnnotation): void {
    if (a.sessionEditorId) {
      this.pdfService.removeEditorAnnotations((s: any) => s.id === a.sessionEditorId || s.customId === a.id);
    }
    this.annotations.update((list) => list.filter((x) => x !== a));
    this.drawPins(a.page);
  }

  focusAnnotation(id: string): void {
    const a = this.annotations().find((x) => x.id === id);
    if (!a) return;
    this.pdfService.scrollPageIntoView(a.page, {top: `${Math.round(a.rect.y * 100)}%`});
    setTimeout(() => document.getElementById(`ann-${id}`)?.focus(), 0);
  }

  private addLog(line: string): void {
    const t = new Date().toLocaleTimeString();
    this.log.update((l) => [`${t}  ${line}`, ...l].slice(0, 40));
  }
}
