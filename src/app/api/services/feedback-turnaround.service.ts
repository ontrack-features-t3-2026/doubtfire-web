import {HttpClient, HttpParams} from '@angular/common/http';
import {Injectable, inject} from '@angular/core';
import {Observable, map} from 'rxjs';
import API_URL from 'src/app/config/constants/apiUrl';

interface FeedbackTurnaroundJson {
  tutorial_id: number | null;
  tutorial_abbreviation: string | null;
  tutor_name: string | null;
  waiting_count: number;
  average_waiting_days: number | null;
  longest_waiting_days: number;
  assessed_count: number;
  average_turnaround_days: number | null;
}

/** How quickly feedback is given in one tutorial of a unit. */
export interface FeedbackTurnaroundRow {
  tutorialId: number | null;
  tutorialAbbreviation: string | null;
  tutorName: string | null;
  waitingCount: number;
  averageWaitingDays: number | null;
  longestWaitingDays: number;
  assessedCount: number;
  averageTurnaroundDays: number | null;
}

@Injectable({providedIn: 'root'})
export class FeedbackTurnaroundService {
  private http = inject(HttpClient);

  /**
   * Staff-only feedback turnaround for each tutorial of a unit.
   * Pass assessedSince to only count feedback given on or after that time.
   */
  public getForUnit(unitId: number, assessedSince?: Date): Observable<FeedbackTurnaroundRow[]> {
    let params = new HttpParams();
    if (assessedSince) {
      params = params.set('assessed_since', assessedSince.toISOString());
    }

    return this.http
      .get<FeedbackTurnaroundJson[]>(`${API_URL}/units/${unitId}/feedback_turnaround`, {params})
      .pipe(
        map((rows) =>
          rows.map((row) => ({
            tutorialId: row.tutorial_id,
            tutorialAbbreviation: row.tutorial_abbreviation,
            tutorName: row.tutor_name,
            waitingCount: row.waiting_count,
            averageWaitingDays: row.average_waiting_days,
            longestWaitingDays: row.longest_waiting_days,
            assessedCount: row.assessed_count,
            averageTurnaroundDays: row.average_turnaround_days,
          })),
        ),
      );
  }
}
