/**
 * One criterion in a task's rubric, written by the convenor.
 * Mirrors MarkingCriterionEntity in the API.
 */
export interface MarkingCriterion {
  id: number;
  taskDefinitionId: number;
  title: string;
  description: string | null;
  position: number;
}

/** The levels a tutor can give. Must match MarkingCriterionResult.levels in the API. */
export type MarkingCriterionLevel = 'needs_improvement' | 'satisfactory' | 'good' | 'excellent';

/** A tutor's rating of one student's task against one criterion. */
export interface MarkingCriterionResult {
  markingCriterionId: number;
  level: MarkingCriterionLevel;
  assessorId: number | null;
  updatedAt: Date | null;
}

/** A rating with its task and criterion, from the staff overview of one student. */
export interface MarkingCriterionRating {
  taskDefinitionId: number;
  taskAbbreviation: string;
  markingCriterionId: number;
  criterionTitle: string;
  level: MarkingCriterionLevel;
  updatedAt: Date | null;
}

/**
 * Levels in display order, lowest first. The labels are placeholders until the
 * team agrees the wording; the API stores the keys, so only this list changes.
 */
export const MARKING_CRITERION_LEVELS: readonly {value: MarkingCriterionLevel; label: string}[] = [
  {value: 'needs_improvement', label: 'Needs improvement'},
  {value: 'satisfactory', label: 'Satisfactory'},
  {value: 'good', label: 'Good'},
  {value: 'excellent', label: 'Excellent'},
];

/** The API allows at most this many criteria per task (MarkingCriterion::MAX_PER_TASK). */
export const MAX_MARKING_CRITERIA_PER_TASK = 6;

export function markingCriterionLevelLabel(
  level: MarkingCriterionLevel | null | undefined,
): string {
  return MARKING_CRITERION_LEVELS.find((l) => l.value === level)?.label ?? 'Not rated';
}
