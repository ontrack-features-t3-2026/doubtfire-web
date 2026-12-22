import {afterEach, describe, expect, it, vi} from 'vitest';
import {BreakpointObserver} from '@angular/cdk/layout';
import {Location} from '@angular/common';
import {ActivatedRoute, convertToParamMap} from '@angular/router';
import {EMPTY, of} from 'rxjs';
import {Project, TaskDefinition} from 'src/app/api/models/doubtfire-model';
import {ProjectService} from 'src/app/api/services/project.service';
import {UnitService} from 'src/app/api/services/unit.service';
import {UserService} from 'src/app/api/services/user.service';
import {FUnitTaskListComponent} from 'src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component';
import {GlobalStateService} from '../../index/global-state.service';
import {ProjectDashboardComponent, SINGLE_PANE_BREAKPOINT} from './project-dashboard.component';

const taskDefinition = {id: 3, abbreviation: 'P1.1', name: 'Hello World'} as TaskDefinition;

/** Builds the dashboard with only what its logic uses, at a phone or desktop width. */
const dashboard = ({phone = true, historyState = null as unknown, numNewComments = 0} = {}) => {
  const project = {
    id: 7,
    findTaskForDefinition: () => ({numNewComments}),
  } as unknown as Project;
  const breakpointObserver = {
    observe: vi.fn((query: string) =>
      of({matches: query === SINGLE_PANE_BREAKPOINT ? phone : false, breakpoints: {}}),
    ),
  };
  const location = {getState: vi.fn(() => historyState), back: vi.fn()};
  const route = {
    parent: {snapshot: {data: {project}, paramMap: convertToParamMap({projectId: '7'})}},
  };
  const component = new ProjectDashboardComponent(
    {} as UserService,
    {get: vi.fn(() => EMPTY)} as unknown as ProjectService,
    {} as UnitService,
    {setView: vi.fn()} as unknown as GlobalStateService,
    route as unknown as ActivatedRoute,
    breakpointObserver as unknown as BreakpointObserver,
    location as unknown as Location,
  );
  return {component, location};
};

describe('ProjectDashboardComponent single-pane layout', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('uses one pane below 960px and both panes above it', () => {
    const phone = dashboard({phone: true}).component;
    phone.ngOnInit();
    expect(phone.isSinglePane).toBe(true);

    const desktop = dashboard({phone: false}).component;
    desktop.ngOnInit();
    expect(desktop.isSinglePane).toBe(false);
  });

  it('keeps both panes when embedded in the staff portfolio page', () => {
    const {component} = dashboard({phone: true});
    component.taskSelectionUrlBase = ['/units', 1, 'portfolios'];
    component.ngOnInit();
    expect(component.isSinglePane).toBe(false);
  });

  it('goes back in history when the task was opened from the list', () => {
    const {component, location} = dashboard({historyState: {fromTaskList: true}});
    component.ngOnInit();
    component.selectedTaskDefinition$.next(taskDefinition);

    component.backToTasks();

    expect(location.back).toHaveBeenCalled();
  });

  it('clears the selection through the list after opening a task from a link', () => {
    const {component, location} = dashboard({historyState: {}});
    const setSelectedTaskDefinition = vi.fn();
    component.ngOnInit();
    (component as unknown as {leftPanel: Partial<FUnitTaskListComponent>}).leftPanel = {
      setSelectedTaskDefinition,
    };
    component.selectedTaskDefinition$.next(taskDefinition);

    component.backToTasks();

    expect(location.back).not.toHaveBeenCalled();
    expect(setSelectedTaskDefinition).toHaveBeenCalledWith(taskDefinition);
  });

  it('remembers the new comment count when a task opens, and clears it once comments are opened', () => {
    const {component} = dashboard({numNewComments: 2});
    component.ngOnInit();

    component.selectedTaskDefinition$.next(taskDefinition);
    expect(component.newCommentsOnOpen).toBe(2);

    component.openPhoneComments();
    expect(component.phoneCommentsOpen).toBe(true);
    expect(component.newCommentsOnOpen).toBe(0);
  });

  it('closes the comments when another task is selected', () => {
    const {component} = dashboard();
    component.ngOnInit();
    component.selectedTaskDefinition$.next(taskDefinition);
    component.openPhoneComments();

    component.selectedTaskDefinition$.next(null);

    expect(component.phoneCommentsOpen).toBe(false);
  });
});
