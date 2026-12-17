import {beforeEach, describe, expect, it, vi} from 'vitest';
import {NO_ERRORS_SCHEMA, SimpleChange} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {EMPTY, Subject, of} from 'rxjs';
import {
  Project,
  Task,
  TaskCommentService,
  TaskService,
  UserService,
} from 'src/app/api/models/doubtfire-model';
import {FeedbackTemplateService} from 'src/app/api/services/feedback-template.service';
import {CommentsModalService} from 'src/app/common/modals/comments-modal/comments-modal.service';
import {AlertService} from 'src/app/common/services/alert.service';
import {DoubtfireConstants} from 'src/app/config/constants/doubtfire-constants';
import {TaskCommentsViewerComponent} from './task-comments-viewer.component';

const taskCommentServiceStub = {
  commentAdded$: EMPTY,
  fetchAll: vi.fn(() => of([])),
};
const taskStatusUpdated$: Subject<unknown> = new Subject();
const taskServiceStub = {taskStatusUpdated$};
const feedbackTemplateServiceStub = {
  query: vi.fn(() => of([])),
};
const alertServiceStub = {
  error: vi.fn(),
};
const emptyProvider = {};

describe('TaskCommentsViewerComponent', () => {
  let component: TaskCommentsViewerComponent;
  let fixture: ComponentFixture<TaskCommentsViewerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [TaskCommentsViewerComponent],
      providers: [
        {provide: TaskCommentService, useValue: taskCommentServiceStub},
        {provide: FeedbackTemplateService, useValue: feedbackTemplateServiceStub},
        {provide: UserService, useValue: emptyProvider},
        {provide: TaskService, useValue: taskServiceStub},
        {provide: DoubtfireConstants, useValue: emptyProvider},
        {provide: CommentsModalService, useValue: emptyProvider},
        {provide: AlertService, useValue: alertServiceStub},
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(TaskCommentsViewerComponent, {set: {template: ''}})
      .compileComponents();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    fixture = TestBed.createComponent(TaskCommentsViewerComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('scrolls to the latest comment when the comments panel becomes visible', () => {
    const scrollDown = vi.spyOn(component, 'scrollDown');

    component.ngOnChanges({
      commentsVisible: new SimpleChange(false, true, false),
    });

    expect(scrollDown).toHaveBeenCalledOnce();
  });

  it('refreshes comments only when the displayed task status changes', () => {
    const displayedTask = {project: {id: 20}, definition: {id: 7}};
    const fetchComments = vi.spyOn(component, 'fetchComments').mockImplementation(() => undefined);
    component.project = displayedTask.project as typeof component.project;
    component.task = displayedTask as typeof component.task;

    taskStatusUpdated$.next({project: {id: 20}, definition: {id: 8}});
    expect(fetchComments).not.toHaveBeenCalled();

    taskStatusUpdated$.next(displayedTask);
    expect(fetchComments).toHaveBeenCalledWith(displayedTask, false);
  });

  it('keeps the empty state hidden while comments for a newly selected task are loading', () => {
    vi.useFakeTimers();

    try {
      const project = {
        id: 5,
        unit: {id: 20, currentUserIsStaff: false},
      } as Project;

      const createTask = (id: number) =>
        ({
          comments: [],
          definition: {id},
          project,
          commentCache: new Map(),
          refreshCommentData: vi.fn(),
        }) as unknown as Task;

      const firstTask = createTask(1);
      const secondTask = createTask(2);
      const pendingComments: Subject<never[]> = new Subject();

      component.task = firstTask;
      component.ngOnChanges({
        task: new SimpleChange(undefined, firstTask, true),
      });

      vi.advanceTimersByTime(100);
      expect(component.loading).toBe(false);

      taskCommentServiceStub.fetchAll.mockReturnValueOnce(pendingComments);

      component.task = secondTask;
      component.ngOnChanges({
        task: new SimpleChange(firstTask, secondTask, false),
      });

      expect(component.loading).toBe(true);

      component.fetchComments(firstTask, false);
      vi.advanceTimersByTime(100);
      expect(component.loading).toBe(true);

      pendingComments.next([]);
      pendingComments.complete();

      vi.advanceTimersByTime(100);
      expect(component.loading).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops loading and displays an alert when fetching comments fails', () => {
    const project = {
      id: 5,
      unit: {id: 20, currentUserIsStaff: false},
    } as Project;

    const task = {
      comments: [],
      definition: {id: 1},
      project,
      commentCache: new Map(),
      refreshCommentData: vi.fn(),
    } as unknown as Task;

    const pendingComments: Subject<never[]> = new Subject();

    taskCommentServiceStub.fetchAll.mockReturnValueOnce(pendingComments);

    component.loading = false;
    component.task = task;

    component.ngOnChanges({
      task: new SimpleChange(undefined, task, true),
    });

    expect(component.loading).toBe(true);

    pendingComments.error(new Error('Network error'));

    expect(component.loading).toBe(false);
    expect(alertServiceStub.error).toHaveBeenCalledOnce();
    expect(alertServiceStub.error).toHaveBeenCalledWith('Error loading feedback comments.');
  });

  it('ignores a failed comments request from a previously selected task', () => {
    const project = {
      id: 5,
      unit: {id: 20, currentUserIsStaff: false},
    } as Project;

    const createTask = (id: number) =>
      ({
        comments: [],
        definition: {id},
        project,
        commentCache: new Map(),
        refreshCommentData: vi.fn(),
      }) as unknown as Task;

    const firstTask = createTask(1);
    const secondTask = createTask(2);

    const firstRequest: Subject<never[]> = new Subject();
    const secondRequest: Subject<never[]> = new Subject();

    taskCommentServiceStub.fetchAll
      .mockReturnValueOnce(firstRequest)
      .mockReturnValueOnce(secondRequest);

    component.task = firstTask;
    component.ngOnChanges({
      task: new SimpleChange(undefined, firstTask, true),
    });

    component.task = secondTask;
    component.ngOnChanges({
      task: new SimpleChange(firstTask, secondTask, false),
    });

    firstRequest.error(new Error('Previous request failed'));

    expect(component.loading).toBe(true);
    expect(alertServiceStub.error).not.toHaveBeenCalled();

    secondRequest.error(new Error('Current request failed'));

    expect(component.loading).toBe(false);
    expect(alertServiceStub.error).toHaveBeenCalledOnce();
  });

  it('loads unit and task feedback templates for staff', () => {
    const project = {
      id: 5,
      unit: {id: 20, currentUserIsStaff: true},
    } as Project;
    const task = {
      comments: [],
      definition: {id: 310},
      project,
      unit: project.unit,
      commentCache: {
        get: vi.fn(),
        add: vi.fn(),
        set: vi.fn(),
        delete: vi.fn(),
      },
      refreshCommentData: vi.fn(),
    } as unknown as Task;
    component.project = project;

    component.fetchComments(task, false);

    expect(feedbackTemplateServiceStub.query).toHaveBeenCalledWith(
      {contextType: 'units', contextId: 20},
      {},
    );
    expect(feedbackTemplateServiceStub.query).toHaveBeenCalledWith(
      {contextType: 'task_definitions', contextId: 310},
      {},
    );
  });
});
