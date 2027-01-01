import {Injectable, Optional} from '@angular/core';
import {BehaviorSubject, Subject} from 'rxjs';
import {Task} from 'src/app/api/models/task';
import {TaskService} from 'src/app/api/services/task.service';
import {UnsavedAnnotationsService} from 'src/app/tasks/task-annotations/unsaved-annotations.service';
import {GlobalStateService} from '../index/global-state.service';

export enum DashboardViews {
  details,
  submission,
  task,
  similarity,
  staff_notes,
  tutor_notes,
  discussion_prompts,
  submission_history,
  annotations,
}

@Injectable({
  providedIn: 'root',
})
export class SelectedTaskService {
  constructor(
    private taskService: TaskService,
    private globalState: GlobalStateService,
    @Optional() private unsavedAnnotations?: UnsavedAnnotationsService,
  ) {}

  private task$: BehaviorSubject<Task> = new BehaviorSubject(null);
  public currentPdfUrl$: BehaviorSubject<string> = new BehaviorSubject(null);

  public currentView$: BehaviorSubject<DashboardViews> = new BehaviorSubject(
    DashboardViews.submission,
  );

  public canLeaveAnnotations(): boolean {
    return this.unsavedAnnotations ? this.unsavedAnnotations.canLeave() : true;
  }

  public setView(view: DashboardViews): boolean {
    if (
      this.currentView$.value === DashboardViews.annotations &&
      view !== DashboardViews.annotations &&
      !this.canLeaveAnnotations()
    ) {
      return false;
    }
    this.currentView$.next(view);
    return true;
  }

  public get hasTaskSheet(): boolean {
    return this.task$.value?.definition?.hasTaskSheet;
  }

  public get hasSubmissionPdf(): boolean {
    return this.task$.value?.hasPdf;
  }

  public checkFooterHeight() {
    if (this.task$.getValue()?.similaritiesDetected) {
      this.globalState.showFooterWarning();
    } else {
      this.globalState.hideFooterWarning();
    }
  }

  public setSelectedTask(task: number | Task) {
    const currentId = this.task$.value?.id;
    const nextId = typeof task === 'number' ? task : task?.id;
    if (currentId !== nextId && !this.canLeaveAnnotations()) {
      return;
    }

    if (typeof task === 'number') {
      this.taskService.get(task).subscribe(this.task$);
    } else {
      this.task$.next(task);

      if (!task) {
        this.currentPdfUrl$.next(null);
        this.currentView$.next(DashboardViews.submission);
        this.checkFooterHeight();
        return;
      }

      task?.getSubmissionDetails().subscribe();
    }
    this.checkFooterHeight();
    this.showSubmission();
  }

  public showTaskSheet() {
    if (!this.setView(DashboardViews.task)) {
      return;
    }
    this.currentPdfUrl$.next(this.task$.value?.definition?.getTaskPDFUrl(false));
  }

  public showSimilarity() {
    this.setView(DashboardViews.similarity);
  }

  public showStaffNotes() {
    this.setView(DashboardViews.staff_notes);
  }

  public showTutorNotes() {
    this.setView(DashboardViews.tutor_notes);
  }

  public showOverseerReports() {
    this.setView(DashboardViews.submission_history);
  }

  public showSubmissionHistory() {
    this.setView(DashboardViews.submission_history);
  }

  public showAnnotations() {
    this.setView(DashboardViews.annotations);
  }

  public showDiscussionPrompts() {
    this.setView(DashboardViews.discussion_prompts);
  }

  public showSubmission() {
    if (!this.task$.value) {
      return;
    }
    if (!this.setView(DashboardViews.submission)) {
      return;
    }
    this.currentPdfUrl$.next(this.task$.value.submissionUrl(false));
  }

  public get selectedTask$(): Subject<Task> {
    return this.task$;
  }

  public get selectedTask(): Task {
    return this.task$.value;
  }
}
