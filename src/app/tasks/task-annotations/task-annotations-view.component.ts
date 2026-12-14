import {
  AnnotationEditorEvent,
  AnnotationEditorLayerRenderedEvent,
  EditorAnnotation,
  NgxExtendedPdfViewerModule,
  NgxExtendedPdfViewerService,
  PageRenderedEvent,
} from 'ngx-extended-pdf-viewer';
import {HttpResponse} from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  computed,
  signal,
} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Observable, forkJoin, of} from 'rxjs';
import {Task} from 'src/app/api/models/task';
import {
  NewTaskAnnotation,
  TaskAnnotation,
  TaskAnnotationKind,
} from 'src/app/api/models/task-annotation';
import {TaskAnnotationService} from 'src/app/api/services/task-annotation.service';
import {TaskService} from 'src/app/api/services/task.service';
import {FileDownloaderService} from 'src/app/common/file-downloader/file-downloader.service';
import {AlertService} from 'src/app/common/services/alert.service';

/** An annotation as this view holds it: saved ones have an id, new ones do not yet. */
interface ViewAnnotation {
  key: string;
  id?: number;
  kind: TaskAnnotationKind;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  comment: string;
  editorData?: Record<string, unknown> | null;
  authorName: string;
  canEdit: boolean;
  /** Saved, but its comment or position changed here since. */
  changed?: boolean;
  /** The pdf.js editor id for highlights and drawings; only valid while this PDF is open. */
  editorId?: string;
}

/**
 * The submission PDF with tutors' annotations on it.
 *
 * Staff can add numbered pins (our own overlay), text highlights and drawings
 * (pdf.js editors), each with a comment, and save them to the API. Everyone else
 * sees the same annotations read-only. Nothing is written into the PDF itself.
 */
@Component({
  selector: 'f-task-annotations-view',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    NgxExtendedPdfViewerModule,
  ],
  templateUrl: './task-annotations-view.component.html',
  styleUrls: ['./task-annotations-view.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskAnnotationsViewComponent implements OnChanges, OnDestroy {
  @Input({required: true}) task: Task;
  /** Whether the current user may add annotations (tutors and convenors). */
  @Input() canAnnotate = false;

  readonly pdfSrc = signal<string | null>(null);
  readonly annotations = signal<ViewAnnotation[]>([]);
  readonly pinMode = signal(false);
  readonly saving = signal(false);
  readonly loading = signal(true);
  readonly selectedKey = signal<string | null>(null);

  readonly unsavedCount = computed(
    () => this.annotations().filter((a) => a.id === undefined || a.changed).length,
  );
  readonly pins = computed(() => this.annotations().filter((a) => a.kind === 'pin'));

  private blobUrl?: string;
  private pageDivs: Map<number, HTMLElement> = new Map();
  /** Saved highlights and drawings waiting for their page's editor layer to exist. */
  private pendingEditors: Map<number, EditorAnnotation[]> = new Map();
  private nextKey = 0;

  constructor(
    private annotationService: TaskAnnotationService,
    private taskService: TaskService,
    private pdfService: NgxExtendedPdfViewerService,
    private fileDownloader: FileDownloaderService,
    private alerts: AlertService,
    private zone: NgZone,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.task && this.task) {
      this.open();
    }
  }

  ngOnDestroy(): void {
    this.releaseBlob();
  }

  // ---- Loading ----------------------------------------------------------

  private open(): void {
    this.releaseBlob();
    this.pdfSrc.set(null);
    this.annotations.set([]);
    this.pageDivs.clear();
    this.pendingEditors.clear();
    this.pinMode.set(false);
    this.loading.set(true);

    this.fileDownloader.downloadBlob(
      this.task.submissionUrl(),
      (url: string, _response: HttpResponse<Blob>) => {
        this.blobUrl = url;
        this.pdfSrc.set(url);
        this.loadAnnotations();
      },
      (error: unknown) => {
        this.loading.set(false);
        this.alerts.error(`Could not load the submission PDF. ${error}`, 6000);
      },
    );
  }

  private loadAnnotations(): void {
    this.annotationService.list(this.task).subscribe({
      next: (list) => {
        this.annotations.set(list.map((a) => this.fromSaved(a)));
        this.queueEditors(this.annotations());
        this.redrawAllPins();
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.alerts.error(`Could not load annotations. ${error}`, 6000);
      },
    });
  }

  private fromSaved(a: TaskAnnotation): ViewAnnotation {
    return {
      key: `saved-${a.id}`,
      id: a.id,
      kind: a.kind,
      page: a.page,
      x: a.x,
      y: a.y,
      width: a.width,
      height: a.height,
      comment: a.comment ?? '',
      editorData: a.editorData,
      authorName: a.authorName,
      canEdit: this.canAnnotate && a.canEdit,
    };
  }

  private releaseBlob(): void {
    if (this.blobUrl) {
      this.fileDownloader.releaseBlob(this.blobUrl);
      this.blobUrl = undefined;
    }
  }

  // ---- Pins: our own overlay, redrawn whenever pdf.js re-renders a page ---

  onPageRendered(event: PageRenderedEvent): void {
    const div: HTMLElement = (event.source as unknown as {div: HTMLElement}).div;
    if (this.pageDivs.get(event.pageNumber) !== div) {
      this.pageDivs.set(event.pageNumber, div);
      div.addEventListener('click', (e) =>
        this.zone.run(() => this.onPageClick(e, event.pageNumber)),
      );
    }
    this.drawPins(event.pageNumber);
  }

  togglePinMode(): void {
    this.pinMode.update((on) => !on);
  }

  private onPageClick(e: MouseEvent, page: number): void {
    if (!this.pinMode() || !this.canAnnotate) {
      return;
    }
    const div = this.pageDivs.get(page);
    if (!div) {
      return;
    }
    const box = div.getBoundingClientRect();
    const pin: ViewAnnotation = {
      key: this.newKey(),
      kind: 'pin',
      page,
      x: this.clamp((e.clientX - box.left) / box.width),
      y: this.clamp((e.clientY - box.top) / box.height),
      width: 0,
      height: 0,
      comment: '',
      authorName: 'You',
      canEdit: true,
    };
    this.annotations.update((list) => [...list, pin]);
    this.drawPins(page);
    this.select(pin.key);
  }

  private redrawAllPins(): void {
    this.pageDivs.forEach((_div, page) => this.drawPins(page));
  }

  private drawPins(page: number): void {
    const div = this.pageDivs.get(page);
    if (!div) {
      return;
    }
    div.querySelectorAll('.annotation-pin').forEach((el) => el.remove());
    for (const a of this.pins()) {
      if (a.page !== page) {
        continue;
      }
      const number = this.pinNumber(a);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'annotation-pin';
      if (a.key === this.selectedKey()) {
        el.classList.add('selected');
      }
      el.textContent = String(number);
      el.title = a.comment || `Pin ${number}`;
      el.setAttribute('aria-label', `Pin ${number} on page ${page}: ${a.comment || 'no comment'}`);
      el.style.left = `${a.x * 100}%`;
      el.style.top = `${a.y * 100}%`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.zone.run(() => this.select(a.key));
      });
      div.appendChild(el);
    }
  }

  pinNumber(a: ViewAnnotation): number {
    return this.pins().indexOf(a) + 1;
  }

  // ---- Highlights and drawings: pdf.js editors ---------------------------

  onEditorEvent(event: AnnotationEditorEvent): void {
    // Read-only viewers can still nudge an editor on screen; nothing is saved.
    if (!this.canAnnotate) {
      return;
    }

    const source = event.source as unknown as {
      id?: string;
      customId?: string;
      pageIndex?: number;
      normalizedPageRect?: {x: number; y: number; width: number; height: number};
    };
    const editorId = source?.id;
    if (!editorId) {
      return;
    }

    if (event.type === 'added') {
      // Saved annotations fire "added" when redrawn: match them by customId.
      const saved = this.annotations().find((a) => this.customIdFor(a) === source.customId);
      if (saved) {
        saved.editorId = editorId;
        return;
      }
      const kind = this.kindFor(event.editorType);
      if (!kind) {
        return;
      }
      const r = source.normalizedPageRect ?? {x: 0, y: 0, width: 0, height: 0};
      const added: ViewAnnotation = {
        key: this.newKey(),
        kind,
        page: (source.pageIndex ?? 0) + 1,
        x: this.clamp(r.x),
        y: this.clamp(r.y),
        width: this.clamp(r.width),
        height: this.clamp(r.height),
        comment: '',
        authorName: 'You',
        canEdit: true,
        editorId,
      };
      this.annotations.update((list) => [...list, added]);
      this.select(added.key, false);
    } else if (event.type === 'removed') {
      const removed = this.annotations().find((a) => a.editorId === editorId);
      if (removed && removed.id === undefined) {
        this.annotations.update((list) => list.filter((a) => a !== removed));
      }
    } else if (event.type === 'moved' || event.type === 'sizeChanged') {
      const moved = this.annotations().find((a) => a.editorId === editorId);
      const r = source.normalizedPageRect;
      if (moved && r && moved.canEdit) {
        Object.assign(moved, {
          x: this.clamp(r.x),
          y: this.clamp(r.y),
          width: this.clamp(r.width),
          height: this.clamp(r.height),
          changed: moved.id !== undefined ? true : moved.changed,
        });
        this.annotations.update((list) => [...list]);
      }
    }
  }

  onEditorLayerRendered(event: AnnotationEditorLayerRenderedEvent): void {
    const list = this.pendingEditors.get(event.pageNumber);
    if (list) {
      this.pendingEditors.delete(event.pageNumber);
      this.pdfService.addEditorAnnotation(list);
    }
  }

  /** Saved highlights and drawings go onto each page once its editor layer exists. */
  private queueEditors(list: ViewAnnotation[]): void {
    for (const a of list) {
      if (!a.editorData) {
        continue;
      }
      const editor = {
        ...a.editorData,
        customId: this.customIdFor(a),
      } as unknown as EditorAnnotation;
      const queued = this.pendingEditors.get(a.page) ?? [];
      queued.push(editor);
      this.pendingEditors.set(a.page, queued);
    }
    // Pages already on screen will not fire the layer event again.
    for (const page of [...this.pendingEditors.keys()]) {
      if (this.pageDivs.has(page)) {
        this.onEditorLayerRendered({pageNumber: page} as AnnotationEditorLayerRenderedEvent);
      }
    }
  }

  private customIdFor(a: ViewAnnotation): string {
    return `ontrack-annotation-${a.id ?? a.key}`;
  }

  private kindFor(editorType: string): TaskAnnotationKind | null {
    const t = (editorType || '').toLowerCase();
    if (t.includes('highlight')) {
      return 'highlight';
    }
    if (t.includes('ink') || t.includes('draw')) {
      return 'drawing';
    }
    return null;
  }

  // ---- Side list ----------------------------------------------------------

  select(key: string, scroll = true): void {
    this.selectedKey.set(key);
    const a = this.annotations().find((x) => x.key === key);
    if (!a) {
      return;
    }
    if (a.kind === 'pin') {
      this.redrawAllPins();
    }
    if (scroll) {
      this.pdfService.scrollPageIntoView(a.page, {top: `${Math.round(a.y * 100)}%`});
    }
    setTimeout(() =>
      document.getElementById(`annotation-${key}`)?.scrollIntoView({block: 'nearest'}),
    );
  }

  label(a: ViewAnnotation): string {
    if (a.kind === 'pin') {
      return `Pin ${this.pinNumber(a)}`;
    }
    return a.kind === 'highlight' ? 'Highlight' : 'Drawing';
  }

  updateComment(a: ViewAnnotation, text: string): void {
    a.comment = text;
    if (a.id !== undefined) {
      a.changed = true;
    }
    this.annotations.update((list) => [...list]);
    if (a.kind === 'pin') {
      this.drawPins(a.page);
    }
  }

  remove(a: ViewAnnotation): void {
    if (a.id === undefined) {
      this.removeLocally(a);
      return;
    }
    if (!confirm(`Delete this ${this.label(a).toLowerCase()} and its comment?`)) {
      return;
    }
    this.annotationService.delete(this.task, a.id).subscribe({
      next: () => this.removeLocally(a),
      error: (error) => this.alerts.error(`Could not delete the annotation. ${error}`, 6000),
    });
  }

  private removeLocally(a: ViewAnnotation): void {
    if (a.editorId) {
      const customId = this.customIdFor(a);
      this.pdfService.removeEditorAnnotations(
        (s: {id?: string; customId?: string}) => s.id === a.editorId || s.customId === customId,
      );
    }
    this.annotations.update((list) => list.filter((x) => x !== a));
    this.drawPins(a.page);
  }

  discardUnsaved(): void {
    this.open();
  }

  // ---- Saving -------------------------------------------------------------

  save(): void {
    if (this.saving() || this.unsavedCount() === 0) {
      return;
    }
    this.saving.set(true);

    const serialized = (this.pdfService.getSerializedAnnotations() ?? []) as unknown as Array<
      Record<string, unknown>
    >;
    const editorDataFor = (a: ViewAnnotation): Record<string, unknown> | undefined => {
      if (a.kind === 'pin' || !a.editorId) {
        return undefined;
      }
      const found = serialized.find(
        (s) => s['id'] === a.editorId || s['customId'] === this.customIdFor(a),
      );
      if (!found) {
        return undefined;
      }
      // The pdf.js id only lives as long as this page; ours goes in customId on restore.
      const {id: _id, customId: _customId, ...rest} = found;
      return rest;
    };

    const fresh = this.annotations().filter((a) => a.id === undefined);
    const changed = this.annotations().filter((a) => a.id !== undefined && a.changed);

    const create$: Observable<TaskAnnotation[]> = fresh.length
      ? this.annotationService.create(
          this.task,
          fresh.map((a): NewTaskAnnotation => ({
            kind: a.kind,
            page: a.page,
            x: a.x,
            y: a.y,
            width: a.width,
            height: a.height,
            comment: a.comment.trim() || undefined,
            editorData: editorDataFor(a),
          })),
        )
      : of([]);
    const updates$ = changed.map((a) =>
      this.annotationService.update(this.task, a.id, {
        comment: a.comment.trim(),
        x: a.x,
        y: a.y,
        width: a.width,
        height: a.height,
        ...(a.kind !== 'pin' ? {editorData: editorDataFor(a)} : {}),
      }),
    );

    forkJoin([create$, ...updates$]).subscribe({
      next: ([created]) => {
        // The API returns new annotations in the order they were sent.
        (created as TaskAnnotation[]).forEach((saved, i) => {
          const local = fresh[i];
          local.id = saved.id;
          local.authorName = saved.authorName;
          local.canEdit = saved.canEdit;
          local.editorData = saved.editorData;
        });
        changed.forEach((a) => (a.changed = false));
        this.annotations.update((list) => [...list]);
        this.saving.set(false);
        this.alerts.success('Annotations saved', 2000);
        if (fresh.length) {
          this.refreshComments();
        }
      },
      error: (error) => {
        this.saving.set(false);
        this.alerts.error(`Could not save annotations. ${error}`, 6000);
      },
    });
  }

  /** Shows the "added N annotations" comment the API just posted. */
  private refreshComments(): void {
    // The comments viewer refetches and merges the task's comments on this event.
    this.taskService.taskStatusUpdated$.emit(this.task);
  }

  // ---- Helpers ------------------------------------------------------------

  private newKey(): string {
    this.nextKey += 1;
    return `new-${this.nextKey}`;
  }

  private clamp(n: number): number {
    return Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
  }
}
