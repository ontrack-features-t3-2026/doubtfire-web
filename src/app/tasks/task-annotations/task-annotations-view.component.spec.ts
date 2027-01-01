import {
  AnnotationEditorEvent,
  AnnotationEditorLayerRenderedEvent,
  NgxExtendedPdfViewerModule,
  NgxExtendedPdfViewerService,
  PageRenderedEvent,
} from 'ngx-extended-pdf-viewer';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {HttpResponse} from '@angular/common/http';
import {EventEmitter, NO_ERRORS_SCHEMA, SimpleChange} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Subscription, of, throwError} from 'rxjs';
import {Task} from 'src/app/api/models/task';
import {TaskAnnotation, TaskAnnotationsSnapshot} from 'src/app/api/models/task-annotation';
import {TaskAnnotationService} from 'src/app/api/services/task-annotation.service';
import {TaskService} from 'src/app/api/services/task.service';
import {FileDownloaderService} from 'src/app/common/file-downloader/file-downloader.service';
import {AlertService} from 'src/app/common/services/alert.service';
import {TaskAnnotationsViewComponent} from './task-annotations-view.component';
import {UnsavedAnnotationsService} from './unsaved-annotations.service';

function makeTask(id: number, url = `/api/projects/${id}/task_def_id/3/submission`): Task {
  return {
    id,
    project: {id},
    definition: {id: 3},
    hasPdf: true,
    submissionUrl: () => url,
  } as unknown as Task;
}

function makeSavedAnnotation(overrides: Partial<TaskAnnotation> = {}): TaskAnnotation {
  return {
    id: 10,
    taskId: 1,
    kind: 'highlight',
    page: 1,
    x: 0.1,
    y: 0.2,
    width: 0.3,
    height: 0.05,
    comment: 'Check this',
    editorData: {annotationType: 9, color: [255, 255, 0]},
    authorId: 5,
    authorName: 'Tess Tutor',
    canEdit: true,
    createdAt: '2026-12-14T00:00:00Z',
    ...overrides,
  };
}

describe('TaskAnnotationsViewComponent', () => {
  let fixture: ComponentFixture<TaskAnnotationsViewComponent>;
  let component: TaskAnnotationsViewComponent;

  let annotationService: {
    list: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let taskService: {taskStatusUpdated$: EventEmitter<Task>};
  let pdfService: {
    addEditorAnnotation: ReturnType<typeof vi.fn>;
    removeEditorAnnotations: ReturnType<typeof vi.fn>;
    getSerializedAnnotations: ReturnType<typeof vi.fn>;
    scrollPageIntoView: ReturnType<typeof vi.fn>;
  };
  let fileDownloader: {
    downloadBlob: ReturnType<typeof vi.fn>;
    releaseBlob: ReturnType<typeof vi.fn>;
  };
  let alerts: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };
  let unsavedAnnotations: UnsavedAnnotationsService;

  const versionV1 = '2026-12-14T01:02:03.456789Z';

  beforeEach(async () => {
    annotationService = {
      list: vi.fn().mockReturnValue(
        of<TaskAnnotationsSnapshot>({
          submissionVersion: versionV1,
          annotations: [],
        }),
      ),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn().mockReturnValue(of(true)),
    };
    taskService = {taskStatusUpdated$: new EventEmitter<Task>()};
    pdfService = {
      addEditorAnnotation: vi.fn(),
      removeEditorAnnotations: vi.fn(),
      getSerializedAnnotations: vi.fn().mockReturnValue([]),
      scrollPageIntoView: vi.fn(),
    };
    fileDownloader = {
      downloadBlob: vi.fn((_url, success) => {
        success('blob:submission-1', new HttpResponse({body: new Blob(['%PDF'])}));
        return new Subscription();
      }),
      releaseBlob: vi.fn(),
    };
    alerts = {
      success: vi.fn(),
      error: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TaskAnnotationsViewComponent],
      providers: [
        {provide: TaskAnnotationService, useValue: annotationService},
        {provide: TaskService, useValue: taskService},
        {provide: NgxExtendedPdfViewerService, useValue: pdfService},
        {provide: FileDownloaderService, useValue: fileDownloader},
        {provide: AlertService, useValue: alerts},
      ],
    })
      .overrideComponent(TaskAnnotationsViewComponent, {
        remove: {imports: [NgxExtendedPdfViewerModule]},
        add: {schemas: [NO_ERRORS_SCHEMA]},
      })
      .compileComponents();

    unsavedAnnotations = TestBed.inject(UnsavedAnnotationsService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function createComponent(task = makeTask(1), canAnnotate = true): HTMLDivElement {
    fixture = TestBed.createComponent(TaskAnnotationsViewComponent);
    component = fixture.componentInstance;
    component.task = task;
    component.canAnnotate = canAnnotate;
    component.ngOnChanges({
      task: new SimpleChange(undefined, task, true),
    });
    fixture.detectChanges();

    const pageDiv = document.createElement('div');
    vi.spyOn(pageDiv, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 400,
      right: 200,
      bottom: 400,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    component.onPageRendered({
      pageNumber: 1,
      source: {div: pageDiv},
    } as unknown as PageRenderedEvent);
    component.onEditorLayerRendered({pageNumber: 1} as AnnotationEditorLayerRenderedEvent);
    fixture.detectChanges();
    return pageDiv;
  }

  it('loads saved annotations, renders pins, queues pdf.js editors and releases the blob on destroy', () => {
    const savedPin = makeSavedAnnotation({
      id: 1,
      kind: 'pin',
      x: 0.25,
      y: 0.5,
      comment: 'Pin note',
      editorData: null,
    });
    const savedHighlight = makeSavedAnnotation({
      id: 2,
      kind: 'highlight',
      comment: 'Highlight note',
    });
    annotationService.list.mockReturnValue(
      of<TaskAnnotationsSnapshot>({
        submissionVersion: versionV1,
        annotations: [savedPin, savedHighlight],
      }),
    );

    const pageDiv = createComponent();

    expect(component.pdfSrc()).toBe('blob:submission-1');
    expect(component.loading()).toBe(false);
    expect(component.annotations()).toHaveLength(2);

    const pinButton = pageDiv.querySelector('.annotation-pin') as HTMLButtonElement;
    expect(pinButton).not.toBeNull();
    expect(pinButton.textContent).toBe('1');
    expect(pinButton.style.left).toBe('25%');
    expect(pinButton.style.top).toBe('50%');

    expect(pdfService.addEditorAnnotation).toHaveBeenCalledWith([
      expect.objectContaining({
        annotationType: 9,
        customId: 'ontrack-annotation-2',
      }),
    ]);

    fixture.destroy();
    expect(fileDownloader.releaseBlob).toHaveBeenCalledWith('blob:submission-1');
  });

  it('renders read-only mode for students without editing tools or mutable handlers', () => {
    annotationService.list.mockReturnValue(
      of<TaskAnnotationsSnapshot>({
        submissionVersion: versionV1,
        annotations: [makeSavedAnnotation({id: 3, comment: 'Read this carefully', canEdit: false})],
      }),
    );

    const pageDiv = createComponent(makeTask(1), false);

    expect(fixture.nativeElement.querySelector('textarea')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Read this carefully');
    expect(fixture.nativeElement.textContent).not.toContain('Add a pin');

    pageDiv.dispatchEvent(new MouseEvent('click', {clientX: 50, clientY: 100}));
    component.onEditorEvent({
      type: 'added',
      editorType: 'highlight',
      source: {id: 'pdfjs-0', pageIndex: 0},
    } as unknown as AnnotationEditorEvent);

    expect(component.annotations()).toHaveLength(1);
  });

  it('drops pins, records highlights, and sends submissionVersion when saving', () => {
    const pageDiv = createComponent();

    component.togglePinMode();
    pageDiv.dispatchEvent(new MouseEvent('click', {clientX: 50, clientY: 100}));

    component.onEditorEvent({
      type: 'added',
      editorType: 'highlight',
      source: {
        id: 'pdfjs_editor_0',
        pageIndex: 0,
        normalizedPageRect: {x: 0.1, y: 0.2, width: 0.4, height: 0.05},
      },
    } as unknown as AnnotationEditorEvent);

    component.updateComment(component.annotations()[0], '  Pin feedback  ');
    pdfService.getSerializedAnnotations.mockReturnValue([
      {id: 'pdfjs_editor_0', annotationType: 9, color: [255, 255, 0]},
    ]);

    annotationService.create.mockReturnValue(
      of([
        makeSavedAnnotation({id: 21, kind: 'pin', comment: 'Pin feedback', editorData: null}),
        makeSavedAnnotation({id: 22, kind: 'highlight', comment: null}),
      ]),
    );

    const refreshed: Task[] = [];
    taskService.taskStatusUpdated$.subscribe((t: Task) => refreshed.push(t));

    component.save();

    expect(annotationService.create).toHaveBeenCalledWith(
      component.task,
      [
        expect.objectContaining({kind: 'pin', page: 1, x: 0.25, y: 0.25, comment: 'Pin feedback'}),
        expect.objectContaining({
          kind: 'highlight',
          page: 1,
          editorData: {annotationType: 9, color: [255, 255, 0]},
        }),
      ],
      versionV1,
    );
    expect(component.unsavedCount()).toBe(0);
    expect(refreshed).toEqual([component.task]);
    expect(alerts.success).toHaveBeenCalled();
  });

  it('does not save new annotations twice when an edit fails in the same save', () => {
    const existing = makeSavedAnnotation({
      id: 10,
      kind: 'pin',
      comment: 'Original',
      editorData: null,
    });
    annotationService.list.mockReturnValue(
      of<TaskAnnotationsSnapshot>({
        submissionVersion: versionV1,
        annotations: [existing],
      }),
    );

    const pageDiv = createComponent();

    // Edit the existing saved annotation and add one brand-new pin.
    component.updateComment(component.annotations()[0], 'Edited comment');
    component.togglePinMode();
    pageDiv.dispatchEvent(new MouseEvent('click', {clientX: 100, clientY: 200}));
    expect(component.unsavedCount()).toBe(2);

    annotationService.create.mockReturnValue(
      of([makeSavedAnnotation({id: 55, kind: 'pin', comment: null, editorData: null})]),
    );
    annotationService.update.mockReturnValueOnce(throwError(() => 'PUT failed'));

    // First Save: POST succeeds, PUT fails.
    component.save();

    expect(annotationService.create).toHaveBeenCalledTimes(1);
    expect(annotationService.update).toHaveBeenCalledTimes(1);
    expect(alerts.error).toHaveBeenCalled();
    // Only the failed edit remains unsaved; the created pin already received id 55.
    expect(component.annotations().map((a) => a.id)).toEqual([10, 55]);
    expect(component.unsavedCount()).toBe(1);

    // Second Save: retries ONLY the failed PUT, never re-POSTing the created pin.
    annotationService.update.mockReturnValueOnce(
      of(makeSavedAnnotation({id: 10, kind: 'pin', comment: 'Edited comment', editorData: null})),
    );
    component.save();

    expect(annotationService.create).toHaveBeenCalledTimes(1);
    expect(annotationService.update).toHaveBeenCalledTimes(2);
    expect(component.unsavedCount()).toBe(0);
    expect(alerts.success).toHaveBeenCalled();
  });

  it('deletes a saved highlight when removed from the PDF viewer toolbar', () => {
    const savedHighlight = makeSavedAnnotation({id: 10, kind: 'highlight'});
    annotationService.list.mockReturnValue(
      of<TaskAnnotationsSnapshot>({
        submissionVersion: versionV1,
        annotations: [savedHighlight],
      }),
    );

    createComponent();

    // pdf.js fires "added" when redrawing the saved highlight onto the page.
    component.onEditorEvent({
      type: 'added',
      editorType: 'highlight',
      source: {id: 'pdfjs_saved_10', customId: 'ontrack-annotation-10'},
    } as unknown as AnnotationEditorEvent);
    expect(component.annotations()).toHaveLength(1);

    // Tutor clicks the delete button in pdf.js's floating toolbar.
    component.onEditorEvent({
      type: 'removed',
      editorType: 'highlight',
      source: {id: 'pdfjs_saved_10'},
    } as unknown as AnnotationEditorEvent);

    expect(annotationService.delete).toHaveBeenCalledTimes(1);
    expect(annotationService.delete).toHaveBeenCalledWith(component.task, 10);
    expect(component.annotations()).toHaveLength(0);
  });

  it('restores a saved highlight if deleting from the PDF toolbar fails or is not permitted', () => {
    const theirs = makeSavedAnnotation({id: 11, kind: 'highlight', canEdit: false});
    const mine = makeSavedAnnotation({id: 12, kind: 'highlight', canEdit: true});
    annotationService.list.mockReturnValue(
      of<TaskAnnotationsSnapshot>({
        submissionVersion: versionV1,
        annotations: [theirs, mine],
      }),
    );

    createComponent();
    pdfService.addEditorAnnotation.mockClear();

    component.onEditorEvent({
      type: 'added',
      editorType: 'highlight',
      source: {id: 'pdfjs_11', customId: 'ontrack-annotation-11'},
    } as unknown as AnnotationEditorEvent);
    component.onEditorEvent({
      type: 'added',
      editorType: 'highlight',
      source: {id: 'pdfjs_12', customId: 'ontrack-annotation-12'},
    } as unknown as AnnotationEditorEvent);

    // Cannot delete another tutor's highlight from the PDF toolbar.
    component.onEditorEvent({
      type: 'removed',
      editorType: 'highlight',
      source: {id: 'pdfjs_11'},
    } as unknown as AnnotationEditorEvent);
    expect(annotationService.delete).not.toHaveBeenCalled();
    expect(component.annotations()).toHaveLength(2);
    expect(pdfService.addEditorAnnotation).toHaveBeenCalledTimes(1);

    // API failure rolls the annotation back into the list and redraws it.
    annotationService.delete.mockReturnValueOnce(throwError(() => 'Server error'));
    component.onEditorEvent({
      type: 'removed',
      editorType: 'highlight',
      source: {id: 'pdfjs_12'},
    } as unknown as AnnotationEditorEvent);
    expect(annotationService.delete).toHaveBeenCalledWith(component.task, 12);
    expect(component.annotations().map((a) => a.id)).toEqual([11, 12]);
    expect(pdfService.addEditorAnnotation).toHaveBeenCalledTimes(2);
  });

  it('does not send a duplicate DELETE when removing a saved highlight from the side list', () => {
    const savedHighlight = makeSavedAnnotation({id: 10, kind: 'highlight'});
    annotationService.list.mockReturnValue(
      of<TaskAnnotationsSnapshot>({
        submissionVersion: versionV1,
        annotations: [savedHighlight],
      }),
    );
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    createComponent();
    component.onEditorEvent({
      type: 'added',
      editorType: 'highlight',
      source: {id: 'pdfjs_saved_10', customId: 'ontrack-annotation-10'},
    } as unknown as AnnotationEditorEvent);

    pdfService.removeEditorAnnotations.mockImplementation(() => {
      component.onEditorEvent({
        type: 'removed',
        editorType: 'highlight',
        source: {id: 'pdfjs_saved_10'},
      } as unknown as AnnotationEditorEvent);
    });

    component.remove(component.annotations()[0]);

    expect(annotationService.delete).toHaveBeenCalledTimes(1);
    expect(component.annotations()).toHaveLength(0);
  });

  it('ignores late PDF downloads so a slow earlier PDF cannot replace a newer one', () => {
    const callbacks: Array<(url: string, res: HttpResponse<Blob>) => void> = [];
    fileDownloader.downloadBlob.mockImplementation((_url, success) => {
      callbacks.push(success);
      return new Subscription();
    });

    const taskA = makeTask(1, '/api/projects/1/submission');
    const taskB = makeTask(2, '/api/projects/2/submission');

    fixture = TestBed.createComponent(TaskAnnotationsViewComponent);
    component = fixture.componentInstance;
    component.task = taskA;
    component.canAnnotate = true;
    component.ngOnChanges({task: new SimpleChange(undefined, taskA, true)});

    // Switch to taskB before taskA's slow PDF finishes downloading.
    component.task = taskB;
    component.ngOnChanges({task: new SimpleChange(taskA, taskB, false)});

    expect(callbacks).toHaveLength(2);

    // Fast PDF (taskB) arrives first, then slow PDF (taskA) arrives late.
    callbacks[1]('blob:fast-b', new HttpResponse({body: new Blob(['%PDF'])}));
    expect(component.pdfSrc()).toBe('blob:fast-b');

    callbacks[0]('blob:slow-a', new HttpResponse({body: new Blob(['%PDF'])}));
    expect(component.pdfSrc()).toBe('blob:fast-b');
    expect(fileDownloader.releaseBlob).toHaveBeenCalledWith('blob:slow-a');
  });

  it('warns before losing unsaved work when changing tab, task, student or closing the window', () => {
    const pageDiv = createComponent();
    const confirmSpy = vi.spyOn(window, 'confirm');

    // No unsaved changes: leaving does not prompt.
    expect(unsavedAnnotations.canLeave()).toBe(true);
    expect(confirmSpy).not.toHaveBeenCalled();

    // Add an unsaved pin.
    component.togglePinMode();
    pageDiv.dispatchEvent(new MouseEvent('click', {clientX: 40, clientY: 80}));
    expect(component.unsavedCount()).toBe(1);

    // Browser beforeunload warns while unsaved work exists.
    const unloadEvent = new Event('beforeunload', {cancelable: true}) as BeforeUnloadEvent;
    const preventSpy = vi.spyOn(unloadEvent, 'preventDefault');
    component.onBeforeUnload(unloadEvent);
    expect(preventSpy).toHaveBeenCalled();

    // Tutor cancels the tab/student switch: guard blocks leaving and work is kept.
    confirmSpy.mockReturnValueOnce(false);
    expect(unsavedAnnotations.canLeave()).toBe(false);
    expect(component.unsavedCount()).toBe(1);

    // Tutor confirms discarding: leaving succeeds and follow-up guards do not double-prompt.
    confirmSpy.mockReturnValueOnce(true);
    expect(unsavedAnnotations.canLeave()).toBe(true);
    expect(unsavedAnnotations.canLeave()).toBe(true);
    expect(confirmSpy).toHaveBeenCalledTimes(2);
  });
});
