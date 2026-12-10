import {beforeEach, describe, expect, it, vi} from 'vitest';
import {NO_ERRORS_SCHEMA, SimpleChange} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of, throwError} from 'rxjs';
import {MarkingCriterionRating} from 'src/app/api/models/marking-criterion';
import {Project} from 'src/app/api/models/project';
import {MarkingCriteriaService} from 'src/app/api/services/marking-criteria.service';
import {MarkingCriteriaOverviewComponent} from './marking-criteria-overview.component';
import {summariseRatings} from './marking-criteria-summary';

function rating(
  task: number,
  title: string,
  level: MarkingCriterionRating['level'],
): MarkingCriterionRating {
  return {
    taskDefinitionId: task,
    taskAbbreviation: `A${task}`,
    markingCriterionId: task * 10 + title.length,
    criterionTitle: title,
    level,
    updatedAt: null,
  };
}

describe('summariseRatings', () => {
  it('counts each level and finds the most common one', () => {
    const summary = summariseRatings([
      rating(1, 'Code quality', 'good'),
      rating(1, 'Testing', 'satisfactory'),
      rating(2, 'Code quality', 'good'),
      rating(2, 'Testing', 'needs_improvement'),
    ]);

    expect(summary.total).toBe(4);
    expect(summary.taskCount).toBe(2);
    expect(summary.counts).toEqual({
      needs_improvement: 1,
      satisfactory: 1,
      good: 2,
      excellent: 0,
    });
    expect(summary.mostCommon).toBe('good');
  });

  it('groups criteria reused across tasks by title, weakest first', () => {
    const summary = summariseRatings([
      rating(1, 'Code quality', 'excellent'),
      rating(2, ' code quality ', 'good'),
      rating(1, 'Testing', 'needs_improvement'),
      rating(3, 'Testing', 'satisfactory'),
    ]);

    expect(summary.criteria.map((c) => c.title)).toEqual(['Testing', 'Code quality']);
    expect(summary.criteria[1].total).toBe(2);
    expect(summary.criteria[1].taskAbbreviations).toEqual(['A1', 'A2']);
  });

  it('breaks a tie in favour of the higher level', () => {
    const summary = summariseRatings([rating(1, 'A', 'satisfactory'), rating(1, 'B', 'good')]);
    expect(summary.mostCommon).toBe('good');
  });

  it('handles a student with no ratings', () => {
    const summary = summariseRatings([]);
    expect(summary.total).toBe(0);
    expect(summary.mostCommon).toBeNull();
    expect(summary.criteria).toEqual([]);
  });
});

describe('MarkingCriteriaOverviewComponent', () => {
  let component: MarkingCriteriaOverviewComponent;
  let fixture: ComponentFixture<MarkingCriteriaOverviewComponent>;
  let service: {getProjectRatings: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    service = {getProjectRatings: vi.fn(() => of([rating(1, 'Testing', 'good')]))};

    await TestBed.configureTestingModule({
      declarations: [MarkingCriteriaOverviewComponent],
      providers: [{provide: MarkingCriteriaService, useValue: service}],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(MarkingCriteriaOverviewComponent, {set: {template: ''}})
      .compileComponents();

    fixture = TestBed.createComponent(MarkingCriteriaOverviewComponent);
    component = fixture.componentInstance;
  });

  function setProject(id: number) {
    const project = {id, student: {name: 'Sam'}} as unknown as Project;
    component.project = project;
    component.ngOnChanges({project: new SimpleChange(undefined, project, true)});
  }

  it("loads the student's ratings and builds one chart bar per level", () => {
    setProject(18);

    expect(service.getProjectRatings).toHaveBeenCalledWith(18);
    expect(component.summary?.total).toBe(1);
    expect(component.chartData.map((d) => d.name)).toEqual([
      'Needs improvement',
      'Satisfactory',
      'Good',
      'Excellent',
    ]);
    expect(component.chartData.find((d) => d.name === 'Good')?.value).toBe(1);
    expect(component.overallDescription).toContain('1 Good');
  });

  it('offers a retry when the ratings cannot be loaded', () => {
    service.getProjectRatings.mockReturnValue(throwError(() => 'Forbidden'));
    setProject(18);

    expect(component.loadFailed).toBe(true);
    expect(component.summary).toBeNull();
  });
});
