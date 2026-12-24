import {beforeEach, describe, expect, it, vi} from 'vitest';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of, throwError} from 'rxjs';
import {Unit} from 'src/app/api/models/unit';
import {
  FeedbackTurnaroundRow,
  FeedbackTurnaroundService,
} from 'src/app/api/services/feedback-turnaround.service';
import {FeedbackTurnaroundComponent} from './feedback-turnaround.component';

const row = (overrides: Partial<FeedbackTurnaroundRow>): FeedbackTurnaroundRow => ({
  tutorialId: 1,
  tutorialAbbreviation: 'LA1-01',
  tutorName: 'Sam Tutor',
  waitingCount: 0,
  averageWaitingDays: null,
  longestWaitingDays: 0,
  assessedCount: 0,
  averageTurnaroundDays: null,
  ...overrides,
});

describe('FeedbackTurnaroundComponent', () => {
  let fixture: ComponentFixture<FeedbackTurnaroundComponent>;
  let component: FeedbackTurnaroundComponent;
  const service = {getForUnit: vi.fn()};

  beforeEach(async () => {
    service.getForUnit.mockReset();
    await TestBed.configureTestingModule({
      declarations: [FeedbackTurnaroundComponent],
      providers: [{provide: FeedbackTurnaroundService, useValue: service}],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(FeedbackTurnaroundComponent, {set: {template: ''}})
      .compileComponents();

    fixture = TestBed.createComponent(FeedbackTurnaroundComponent);
    component = fixture.componentInstance;
    component.unit = {id: 3} as Unit;
  });

  it('loads the whole teaching period on start', () => {
    service.getForUnit.mockReturnValue(of([row({waitingCount: 2})]));

    component.ngOnInit();

    expect(service.getForUnit).toHaveBeenCalledWith(3, undefined);
    expect(component.rows[0].waitingCount).toBe(2);
    expect(component.loading).toBe(false);
  });

  it('asks for the last 4 weeks when that range is chosen', () => {
    service.getForUnit.mockReturnValue(of([]));

    component.setRange('last-4-weeks');

    const since: Date = service.getForUnit.mock.calls[0][1];
    const days = (Date.now() - since.getTime()) / (24 * 60 * 60 * 1000);
    expect(Math.round(days)).toBe(28);
  });

  it('finds the tutorial with the slowest average turnaround', () => {
    service.getForUnit.mockReturnValue(
      of([
        row({tutorialAbbreviation: 'A', averageTurnaroundDays: 2}),
        row({tutorialAbbreviation: 'B', averageTurnaroundDays: 6.5}),
        row({tutorialAbbreviation: 'C', averageTurnaroundDays: null}),
      ]),
    );

    component.ngOnInit();

    expect(component.slowestTutorial?.tutorialAbbreviation).toBe('B');
  });

  it('shows an error state when the request fails', () => {
    service.getForUnit.mockReturnValue(throwError(() => new Error('403')));

    component.ngOnInit();

    expect(component.failed).toBe(true);
    expect(component.rows).toEqual([]);
  });
});
