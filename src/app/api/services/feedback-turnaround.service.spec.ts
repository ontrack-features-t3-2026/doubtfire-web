import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import API_URL from 'src/app/config/constants/apiUrl';
import {FeedbackTurnaroundRow, FeedbackTurnaroundService} from './feedback-turnaround.service';

describe('FeedbackTurnaroundService', () => {
  let service: FeedbackTurnaroundService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FeedbackTurnaroundService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the turnaround for a unit and maps it to camelCase', () => {
    let rows: FeedbackTurnaroundRow[] = [];
    service.getForUnit(3).subscribe((result) => (rows = result));

    http.expectOne(`${API_URL}/units/3/feedback_turnaround`).flush([
      {
        tutorial_id: 5,
        tutorial_abbreviation: 'LA1-01',
        tutor_name: 'Sam Tutor',
        waiting_count: 2,
        average_waiting_days: 1.5,
        longest_waiting_days: 2,
        assessed_count: 4,
        average_turnaround_days: 3.2,
      },
    ]);

    expect(rows).toEqual([
      {
        tutorialId: 5,
        tutorialAbbreviation: 'LA1-01',
        tutorName: 'Sam Tutor',
        waitingCount: 2,
        averageWaitingDays: 1.5,
        longestWaitingDays: 2,
        assessedCount: 4,
        averageTurnaroundDays: 3.2,
      },
    ]);
  });

  it('sends assessed_since when a start date is given', () => {
    const since = new Date('2026-12-01T00:00:00Z');
    service.getForUnit(3, since).subscribe();

    const request = http.expectOne((req) => req.url === `${API_URL}/units/3/feedback_turnaround`);
    expect(request.request.params.get('assessed_since')).toBe(since.toISOString());
    request.flush([]);
  });
});
