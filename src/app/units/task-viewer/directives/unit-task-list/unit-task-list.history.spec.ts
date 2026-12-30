import {describe, expect, it, vi} from 'vitest';
import {ActivatedRoute, Router, convertToParamMap} from '@angular/router';
import {BehaviorSubject, of} from 'rxjs';
import {TaskDefinition} from 'src/app/api/models/doubtfire-model';
import {FUnitTaskListComponent} from './unit-task-list.component';

// Kept apart from unit-task-list.component.spec.ts so this and UI-S2-02 (PR 22) don't
// edit the same test file.
const taskDefinition = (id: number, abbreviation: string): TaskDefinition =>
  ({id, seq: id, abbreviation, name: abbreviation}) as TaskDefinition;

describe('FUnitTaskListComponent browser history', () => {
  const projectRoute = {
    paramMap: of(convertToParamMap({})),
    parent: {snapshot: {data: {project: {}}, paramMap: convertToParamMap({projectId: '7'})}},
  } as unknown as ActivatedRoute;

  const listWithRouter = (addToHistory: boolean) => {
    const navigateByUrl = vi.fn().mockResolvedValue(true);
    const router = {createUrlTree: vi.fn((commands) => commands), navigateByUrl};
    const list = new FUnitTaskListComponent(router as unknown as Router, projectRoute);
    list.addToHistory = addToHistory;
    list.selectedTaskDefinition$ = new BehaviorSubject<TaskDefinition>(null);
    return {list, navigateByUrl};
  };

  it('adds a history entry when opening a task in the single-pane layout', () => {
    const {list, navigateByUrl} = listWithRouter(true);

    list.setSelectedTaskDefinition(taskDefinition(1, 'P1'));

    expect(navigateByUrl).toHaveBeenCalledWith(['/projects', '7', 'dashboard', 'P1'], {
      replaceUrl: false,
      state: {fromTaskList: true},
    });
  });

  it('replaces the history entry when closing a task in the single-pane layout', () => {
    const {list, navigateByUrl} = listWithRouter(true);
    const task = taskDefinition(1, 'P1');
    list.selectedTaskDef = task;

    list.setSelectedTaskDefinition(task);

    expect(navigateByUrl).toHaveBeenCalledWith(['/projects', '7', 'dashboard'], {
      replaceUrl: true,
      state: undefined,
    });
  });

  it('keeps replacing the history entry on wider screens', () => {
    const {list, navigateByUrl} = listWithRouter(false);

    list.setSelectedTaskDefinition(taskDefinition(1, 'P1'));

    expect(navigateByUrl).toHaveBeenCalledWith(['/projects', '7', 'dashboard', 'P1'], {
      replaceUrl: true,
      state: undefined,
    });
  });
});
