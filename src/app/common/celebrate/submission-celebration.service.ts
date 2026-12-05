import {Injectable} from '@angular/core';
import type {Task} from 'src/app/api/models/task';
import type {TaskStatusEnum} from 'src/app/api/models/task-status';
import {
  RESUBMIT_FROM_STATUSES,
  SubmissionCelebration,
  buildSubmissionCelebration,
  classifySubmissionTiming,
} from './submission-timing';

/**
 * Prepares the Ready for Feedback confirmation displayed
 * within the upload submission modal.
 */
@Injectable({
  providedIn: 'root',
})
export class SubmissionCelebrationService {
  /**
   * Describes the celebration for a task that has just become Ready for Feedback,
   * or null when this viewer should not see one.
   */
  public describe(
    task: Task,
    previousStatus: TaskStatusEnum | undefined,
    now: Date = new Date(),
  ): SubmissionCelebration | null {
    if (task?.unit?.myRole !== 'Student') {
      return null;
    }

    const timing = classifySubmissionTiming(now, task.localDueDate(), task.localDeadlineDate());

    return buildSubmissionCelebration({
      timing: task.status === 'time_exceeded' ? 'after_due' : timing,
      resubmission: !!previousStatus && RESUBMIT_FROM_STATUSES.includes(previousStatus),
      abbreviation: task.definition?.abbreviation ?? '',
      name: task.definition?.name ?? '',
    });
  }
}
