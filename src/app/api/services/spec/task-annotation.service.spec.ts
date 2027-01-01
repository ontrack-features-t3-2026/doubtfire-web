import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {provideHttpClient, withInterceptorsFromDi, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {Task} from 'src/app/api/models/task';
import API_URL from 'src/app/config/constants/apiUrl';
import {TaskAnnotationService} from '../task-annotation.service';

describe('TaskAnnotationService', () => {
  let service: TaskAnnotationService;
  let httpMock: HttpTestingController;
  const task = {project: {id: 7}, definition: {id: 3}} as unknown as Task;
  const base = `${API_URL}/projects/7/task_def_id/3/annotations`;

  const json = {
    id: 1,
    task_id: 11,
    kind: 'highlight',
    page: 2,
    x: 0.1,
    y: 0.2,
    width: 0.3,
    height: 0.04,
    comment: 'Wrong formula',
    editor_data: {annotationType: 9},
    author_id: 5,
    author_name: 'Tess Tutor',
    can_edit: true,
    created_at: '2026-12-14T00:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(TaskAnnotationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lists annotations with the submission version and maps them to camelCase', () => {
    let result;
    service.list(task).subscribe((snapshot) => (result = snapshot));

    httpMock.expectOne({method: 'GET', url: base}).flush({
      submission_version: '2026-12-14T00:00:00.123456Z',
      annotations: [json],
    });

    expect(result).toEqual({
      submissionVersion: '2026-12-14T00:00:00.123456Z',
      annotations: [
        expect.objectContaining({
          id: 1,
          kind: 'highlight',
          page: 2,
          editorData: {annotationType: 9},
          authorName: 'Tess Tutor',
          canEdit: true,
        }),
      ],
    });
  });

  it('creates several annotations in one request with snake_case fields and submission_version', () => {
    service
      .create(
        task,
        [
          {kind: 'pin', page: 1, x: 0.5, y: 0.5, width: 0, height: 0, comment: 'Look here'},
          {
            kind: 'highlight',
            page: 2,
            x: 0.1,
            y: 0.2,
            width: 0.3,
            height: 0.04,
            editorData: {a: 1},
          },
        ],
        '2026-12-14T00:00:00.123456Z',
      )
      .subscribe();

    const req = httpMock.expectOne({method: 'POST', url: base});
    expect(req.request.body.submission_version).toBe('2026-12-14T00:00:00.123456Z');
    expect(req.request.body.annotations).toHaveLength(2);
    expect(req.request.body.annotations[0]).toEqual({
      kind: 'pin',
      page: 1,
      x: 0.5,
      y: 0.5,
      width: 0,
      height: 0,
      comment: 'Look here',
    });
    expect(req.request.body.annotations[1].editor_data).toEqual({a: 1});
    req.flush([json, json]);
  });

  it('updates and deletes one annotation by id', () => {
    service.update(task, 1, {comment: 'Changed'}, '2026-12-14T00:00:00.123456Z').subscribe();
    const put = httpMock.expectOne({method: 'PUT', url: `${base}/1`});
    expect(put.request.body).toEqual({
      comment: 'Changed',
      submission_version: '2026-12-14T00:00:00.123456Z',
    });
    put.flush(json);

    service.delete(task, 1).subscribe();
    httpMock.expectOne({method: 'DELETE', url: `${base}/1`}).flush(true);
  });
});
