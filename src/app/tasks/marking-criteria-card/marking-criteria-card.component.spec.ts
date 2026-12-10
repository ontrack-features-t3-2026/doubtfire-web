import {beforeEach, describe, expect, it, vi} from 'vitest';
import {NO_ERRORS_SCHEMA, SimpleChange} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of, throwError} from 'rxjs';
import {MarkingCriterion, MarkingCriterionResult} from 'src/app/api/models/marking-criterion';
import {Task} from 'src/app/api/models/task';
import {MarkingCriteriaService} from 'src/app/api/services/marking-criteria.service';
import {AlertService} from 'src/app/common/services/alert.service';
import {MarkingCriteriaCardComponent} from './marking-criteria-card.component';

const criteria: MarkingCriterion[] = [
  {id: 1, taskDefinitionId: 7, title: 'Structure', description: null, position: 0},
  {id: 2, taskDefinitionId: 7, title: 'Testing', description: 'Edge cases', position: 1},
];

function result(id: number, level: MarkingCriterionResult['level']): MarkingCriterionResult {
  return {markingCriterionId: id, level, assessorId: 5, updatedAt: new Date()};
}

function makeTask(status = 'ready_for_feedback', enabled = true): Task {
  return {
    status,
    unit: {id: 3},
    project: {id: 11},
    definition: {id: 7, markingCriteriaEnabled: enabled},
  } as unknown as Task;
}

describe('MarkingCriteriaCardComponent', () => {
  let component: MarkingCriteriaCardComponent;
  let fixture: ComponentFixture<MarkingCriteriaCardComponent>;
  let service: {
    getCriteria: ReturnType<typeof vi.fn>;
    getResults: ReturnType<typeof vi.fn>;
    saveResults: ReturnType<typeof vi.fn>;
  };
  let alerts: {error: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    service = {
      getCriteria: vi.fn(() => of(criteria)),
      getResults: vi.fn(() => of([result(1, 'good')])),
      saveResults: vi.fn(),
    };
    alerts = {error: vi.fn()};

    await TestBed.configureTestingModule({
      declarations: [MarkingCriteriaCardComponent],
      providers: [
        {provide: MarkingCriteriaService, useValue: service},
        {provide: AlertService, useValue: alerts},
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(MarkingCriteriaCardComponent, {set: {template: ''}})
      .compileComponents();

    fixture = TestBed.createComponent(MarkingCriteriaCardComponent);
    component = fixture.componentInstance;
  });

  function setTask(task: Task, canRate: boolean) {
    component.task = task;
    component.canRate = canRate;
    component.ngOnChanges({
      task: new SimpleChange(undefined, task, true),
      canRate: new SimpleChange(undefined, canRate, true),
    });
  }

  it('loads nothing when the task does not use marking criteria', () => {
    setTask(makeTask('ready_for_feedback', false), true);

    expect(component.enabled).toBe(false);
    expect(service.getCriteria).not.toHaveBeenCalled();
  });

  it('shows a tutor how many criteria are rated', () => {
    setTask(makeTask(), true);

    expect(service.getCriteria).toHaveBeenCalledWith(3, 7);
    expect(service.getResults).toHaveBeenCalledWith(11, 7);
    expect(component.ratedCount).toBe(1);
    expect(component.allRated).toBe(false);
    expect(component.levelFor(criteria[1])).toBeNull();
  });

  it('saves one rating at a time and reports when all are rated', () => {
    service.saveResults.mockReturnValue(of([result(1, 'good'), result(2, 'excellent')]));
    setTask(makeTask(), true);

    component.rate(criteria[1], 'excellent');

    expect(service.saveResults).toHaveBeenCalledWith(11, 7, [
      {markingCriterionId: 2, level: 'excellent'},
    ]);
    expect(component.levelFor(criteria[1])).toBe('excellent');
    expect(component.allRated).toBe(true);
  });

  it('puts the previous rating back when saving fails', () => {
    service.saveResults.mockReturnValue(throwError(() => 'Server error'));
    setTask(makeTask(), true);

    component.rate(criteria[0], 'satisfactory');

    expect(component.levelFor(criteria[0])).toBe('good');
    expect(component.savingIds.size).toBe(0);
    expect(alerts.error).toHaveBeenCalled();
  });

  it('does not let a student rate', () => {
    setTask(makeTask(), false);

    component.rate(criteria[1], 'excellent');

    expect(service.saveResults).not.toHaveBeenCalled();
  });

  it('shows a student their ratings only once the task is complete', () => {
    setTask(makeTask('ready_for_feedback'), false);
    expect(component.showRatings).toBe(false);

    setTask(makeTask('complete'), false);
    expect(component.showRatings).toBe(true);
  });

  it('offers a retry when loading fails', () => {
    service.getCriteria.mockReturnValue(throwError(() => 'Server error'));
    setTask(makeTask(), true);

    expect(component.loadFailed).toBe(true);
    expect(component.loading).toBe(false);
  });
});
