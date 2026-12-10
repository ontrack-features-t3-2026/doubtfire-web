import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import API_URL from 'src/app/config/constants/apiUrl';
import {MarkingCriteriaService} from './marking-criteria.service';

describe('MarkingCriteriaService', () => {
  let service: MarkingCriteriaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MarkingCriteriaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads criteria in position order and maps them to camelCase', () => {
    let titles: string[] = [];
    service.getCriteria(3, 7).subscribe((criteria) => {
      titles = criteria.map((c) => c.title);
      expect(criteria[0].taskDefinitionId).toBe(7);
    });

    http.expectOne(`${API_URL}/units/3/task_definitions/7/marking_criteria`).flush([
      {id: 2, task_definition_id: 7, title: 'Second', description: null, position: 1},
      {id: 1, task_definition_id: 7, title: 'First', description: 'Look for x', position: 0},
    ]);

    expect(titles).toEqual(['First', 'Second']);
  });

  it('sends ratings in the shape the API expects', () => {
    service.saveResults(11, 7, [{markingCriterionId: 1, level: 'good'}]).subscribe((results) => {
      expect(results[0].markingCriterionId).toBe(1);
      expect(results[0].updatedAt).toBeInstanceOf(Date);
    });

    const request = http.expectOne(`${API_URL}/projects/11/task_def_id/7/marking_criteria_results`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({results: [{marking_criterion_id: 1, level: 'good'}]});
    request.flush([
      {marking_criterion_id: 1, level: 'good', assessor_id: 5, updated_at: '2026-12-10T01:00:00Z'},
    ]);
  });

  it('creates, updates and deletes criteria on the task definition', () => {
    service.createCriterion(3, 7, {title: 'Tests pass'}).subscribe();
    const create = http.expectOne(`${API_URL}/units/3/task_definitions/7/marking_criteria`);
    expect(create.request.method).toBe('POST');
    create.flush({
      id: 9,
      task_definition_id: 7,
      title: 'Tests pass',
      description: null,
      position: 0,
    });

    service.updateCriterion(3, 7, 9, {position: 2}).subscribe();
    const update = http.expectOne(`${API_URL}/units/3/task_definitions/7/marking_criteria/9`);
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({position: 2});
    update.flush({
      id: 9,
      task_definition_id: 7,
      title: 'Tests pass',
      description: null,
      position: 2,
    });

    service.deleteCriterion(3, 7, 9).subscribe();
    const remove = http.expectOne(`${API_URL}/units/3/task_definitions/7/marking_criteria/9`);
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null, {status: 204, statusText: 'No Content'});
  });

  it("loads a student's ratings across the unit for the staff overview", () => {
    service.getProjectRatings(18).subscribe((ratings) => {
      expect(ratings).toEqual([
        {
          taskDefinitionId: 7,
          taskAbbreviation: 'A1',
          markingCriterionId: 1,
          criterionTitle: 'Testing',
          level: 'good',
          updatedAt: null,
        },
      ]);
    });

    http.expectOne(`${API_URL}/projects/18/marking_criteria_results`).flush([
      {
        task_definition_id: 7,
        task_abbreviation: 'A1',
        marking_criterion_id: 1,
        criterion_title: 'Testing',
        level: 'good',
        updated_at: null,
      },
    ]);
  });
});
