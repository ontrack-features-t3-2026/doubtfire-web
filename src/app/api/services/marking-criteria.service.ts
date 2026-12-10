import {HttpClient} from '@angular/common/http';
import {Injectable, inject} from '@angular/core';
import {Observable, map} from 'rxjs';
import API_URL from 'src/app/config/constants/apiUrl';
import {
  MarkingCriterion,
  MarkingCriterionLevel,
  MarkingCriterionRating,
  MarkingCriterionResult,
} from '../models/marking-criterion';

interface MarkingCriterionJson {
  id: number;
  task_definition_id: number;
  title: string;
  description: string | null;
  position: number;
}

interface MarkingCriterionResultJson {
  marking_criterion_id: number;
  level: MarkingCriterionLevel;
  assessor_id: number | null;
  updated_at: string | null;
}

interface MarkingCriterionRatingJson {
  task_definition_id: number;
  task_abbreviation: string;
  marking_criterion_id: number;
  criterion_title: string;
  level: MarkingCriterionLevel;
  updated_at: string | null;
}

export interface MarkingCriterionChanges {
  title?: string;
  description?: string | null;
  position?: number;
}

/**
 * Talks to the marking criteria (rubric) API.
 *
 * - Convenors and admins add, edit and remove a task's criteria.
 * - Tutors save ratings for a student's task; a partial set is allowed.
 * - Students only get their ratings back once the task is complete.
 */
@Injectable({providedIn: 'root'})
export class MarkingCriteriaService {
  private readonly http = inject(HttpClient);

  public getCriteria(unitId: number, taskDefinitionId: number): Observable<MarkingCriterion[]> {
    return this.http
      .get<MarkingCriterionJson[]>(this.criteriaUrl(unitId, taskDefinitionId))
      .pipe(map((rows) => rows.map(toCriterion).sort(byPosition)));
  }

  public createCriterion(
    unitId: number,
    taskDefinitionId: number,
    changes: MarkingCriterionChanges & {title: string},
  ): Observable<MarkingCriterion> {
    return this.http
      .post<MarkingCriterionJson>(this.criteriaUrl(unitId, taskDefinitionId), changes)
      .pipe(map(toCriterion));
  }

  public updateCriterion(
    unitId: number,
    taskDefinitionId: number,
    criterionId: number,
    changes: MarkingCriterionChanges,
  ): Observable<MarkingCriterion> {
    return this.http
      .put<MarkingCriterionJson>(
        `${this.criteriaUrl(unitId, taskDefinitionId)}/${criterionId}`,
        changes,
      )
      .pipe(map(toCriterion));
  }

  public deleteCriterion(
    unitId: number,
    taskDefinitionId: number,
    criterionId: number,
  ): Observable<void> {
    return this.http
      .delete(`${this.criteriaUrl(unitId, taskDefinitionId)}/${criterionId}`)
      .pipe(map(() => undefined));
  }

  public getResults(
    projectId: number,
    taskDefinitionId: number,
  ): Observable<MarkingCriterionResult[]> {
    return this.http
      .get<MarkingCriterionResultJson[]>(this.resultsUrl(projectId, taskDefinitionId))
      .pipe(map((rows) => rows.map(toResult)));
  }

  public saveResults(
    projectId: number,
    taskDefinitionId: number,
    ratings: {markingCriterionId: number; level: MarkingCriterionLevel}[],
  ): Observable<MarkingCriterionResult[]> {
    const body = {
      results: ratings.map((r) => ({marking_criterion_id: r.markingCriterionId, level: r.level})),
    };
    return this.http
      .put<MarkingCriterionResultJson[]>(this.resultsUrl(projectId, taskDefinitionId), body)
      .pipe(map((rows) => rows.map(toResult)));
  }

  /** Every rating a student has had in the unit (staff only), for the portfolio overview. */
  public getProjectRatings(projectId: number): Observable<MarkingCriterionRating[]> {
    return this.http
      .get<MarkingCriterionRatingJson[]>(
        `${API_URL}/projects/${projectId}/marking_criteria_results`,
      )
      .pipe(
        map((rows) =>
          rows.map((row) => ({
            taskDefinitionId: row.task_definition_id,
            taskAbbreviation: row.task_abbreviation,
            markingCriterionId: row.marking_criterion_id,
            criterionTitle: row.criterion_title,
            level: row.level,
            updatedAt: row.updated_at ? new Date(row.updated_at) : null,
          })),
        ),
      );
  }

  private criteriaUrl(unitId: number, taskDefinitionId: number): string {
    return `${API_URL}/units/${unitId}/task_definitions/${taskDefinitionId}/marking_criteria`;
  }

  private resultsUrl(projectId: number, taskDefinitionId: number): string {
    return `${API_URL}/projects/${projectId}/task_def_id/${taskDefinitionId}/marking_criteria_results`;
  }
}

function toCriterion(json: MarkingCriterionJson): MarkingCriterion {
  return {
    id: json.id,
    taskDefinitionId: json.task_definition_id,
    title: json.title,
    description: json.description,
    position: json.position,
  };
}

function toResult(json: MarkingCriterionResultJson): MarkingCriterionResult {
  return {
    markingCriterionId: json.marking_criterion_id,
    level: json.level,
    assessorId: json.assessor_id,
    updatedAt: json.updated_at ? new Date(json.updated_at) : null,
  };
}

function byPosition(a: MarkingCriterion, b: MarkingCriterion): number {
  return a.position - b.position || a.id - b.id;
}
