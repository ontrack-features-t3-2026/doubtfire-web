import {beforeEach, describe, expect, it} from 'vitest';
import {HttpClient, provideHttpClient} from '@angular/common/http';
import {TestBed} from '@angular/core/testing';
import {TaskService} from '../task.service';

describe('TaskService feedback mapping', () => {
  let service: TaskService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });

    service = new TaskService(
      TestBed.inject(HttpClient),
      {} as never,
    );
  });

  it.each([true, false])(
    'maps has_feedback=%s to hasFeedback',
    (hasFeedback) => {
      const task = service.buildInstance({
        id: 1,
        has_feedback: hasFeedback,
      });

      expect(task.hasFeedback).toBe(hasFeedback);
    },
  );

  it('preserves unknown feedback availability', () => {
    const task = service.buildInstance({
      id: 1,
    });

    expect(task.hasFeedback).toBeUndefined();
  });
});
