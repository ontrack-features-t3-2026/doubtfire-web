import {afterEach, describe, expect, it, vi} from 'vitest';
import {TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import {of} from 'rxjs';
import {ProjectService} from 'src/app/api/services/project.service';
import {TaskService} from 'src/app/api/services/task.service';
import {SubmissionCelebrationService} from 'src/app/common/celebrate/submission-celebration.service';
import {AlertService} from 'src/app/common/services/alert.service';
import {EmojiService} from 'src/app/common/services/emoji.service';
import {PrivacyPolicy} from 'src/app/config/privacy-policy/privacy-policy';
import {UploadSubmissionModalComponent} from './upload-submission-modal.component';

describe('UploadSubmissionModalComponent upload completion', () => {
  const ready = {id: 1, project_id: 2, status: 'ready_for_feedback'};

  function setup(options: {isTestSubmission?: boolean; reuploadEvidence?: boolean} = {}) {
    const task = {
      status: 'working_on_it',
      definition: {uploadRequirements: []},
      unit: {myRole: 'Student'},
      project: null,
      submissionUrl: () => '/submission',
      testSubmissionUrl: () => '/test-submission',
      updateFromJson: vi.fn(),
      processTaskStatusChange: vi.fn(),
    };
    const dialogRef = {close: vi.fn()};
    const alerts = {error: vi.fn(), success: vi.fn()};
    const confirmation = {headline: 'Ready for feedback'};
    const celebration = {describe: vi.fn().mockReturnValue(confirmation)};
    const project = {id: 2};
    const projects = {loadProject: vi.fn().mockReturnValue(of(project))};

    TestBed.configureTestingModule({
      providers: [
        UploadSubmissionModalComponent,
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            task,
            originalTaskStatus: task.status,
            isTestSubmission: false,
            reuploadEvidence: false,
            ...options,
          },
        },
        {provide: MatDialogRef, useValue: dialogRef},
        {provide: MatDialog, useValue: {}},
        {provide: TaskService, useValue: {mapping: {}}},
        {provide: ProjectService, useValue: projects},
        {provide: PrivacyPolicy, useValue: {}},
        {provide: AlertService, useValue: alerts},
        {provide: EmojiService, useValue: {}},
        {provide: SubmissionCelebrationService, useValue: celebration},
      ],
    });

    const modal = TestBed.inject(UploadSubmissionModalComponent);
    return {modal, task, dialogRef, alerts, celebration, confirmation, projects, project};
  }

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('waits for completion, shows the confirmation, then closes once', () => {
    const {modal, task, dialogRef, alerts, celebration, confirmation} = setup();
    vi.useFakeTimers();
    modal.submissionType = 'ready_for_feedback';

    modal.onUploadSuccess(ready);
    expect(modal.celebration).toBeNull();
    expect(task.processTaskStatusChange).not.toHaveBeenCalled();
    expect(dialogRef.close).not.toHaveBeenCalled();

    modal.onUploadComplete();
    expect(celebration.describe).toHaveBeenCalledWith(task, 'working_on_it');
    expect(modal.celebration).toBe(confirmation);
    expect(task.processTaskStatusChange).toHaveBeenCalledWith('ready_for_feedback', alerts, true);

    vi.advanceTimersByTime(2499);
    expect(dialogRef.close).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith({value: task});
  });

  it('does not report success when completion arrives without a successful response', () => {
    const {modal, dialogRef, celebration, task} = setup();
    modal.onUploadComplete();
    expect(celebration.describe).not.toHaveBeenCalled();
    expect(task.processTaskStatusChange).not.toHaveBeenCalled();
    expect(dialogRef.close).not.toHaveBeenCalled();
  });

  it('reports an invalid response and closes once without a success message', () => {
    const {modal, task, dialogRef, alerts, celebration} = setup();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    modal.onUploadSuccess({error: 'Upload failed'});
    modal.onUploadComplete();

    expect(alerts.error).toHaveBeenCalledOnce();
    expect(alerts.success).not.toHaveBeenCalled();
    expect(celebration.describe).not.toHaveBeenCalled();
    expect(task.processTaskStatusChange).not.toHaveBeenCalled();
    expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith({value: task});
  });

  it('closes a Need Help submission with normal status feedback', () => {
    const {modal, task, dialogRef, alerts, celebration} = setup();
    modal.submissionType = 'need_help';
    modal.onUploadSuccess({...ready, status: 'need_help'});
    modal.onUploadComplete();

    expect(celebration.describe).not.toHaveBeenCalled();
    expect(task.processTaskStatusChange).toHaveBeenCalledWith('need_help', alerts, false);
    expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith({value: task});
  });

  it('refreshes the project and closes after a test submission', () => {
    const {modal, task, dialogRef, celebration, projects, project} = setup({
      isTestSubmission: true,
    });
    modal.submissionType = 'test_submission';
    modal.onUploadSuccess(ready);
    modal.onUploadComplete();

    expect(projects.loadProject).toHaveBeenCalledWith(ready.project_id, task.unit);
    expect(task.project).toBe(project);
    expect(celebration.describe).not.toHaveBeenCalled();
    expect(task.processTaskStatusChange).not.toHaveBeenCalled();
    expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith({value: task});
  });

  it('closes an evidence re-upload without showing a new celebration', () => {
    const {modal, task, dialogRef, alerts, celebration} = setup({reuploadEvidence: true});
    modal.submissionType = 'reupload_evidence';
    modal.onUploadSuccess(ready);
    modal.onUploadComplete();

    expect(celebration.describe).not.toHaveBeenCalled();
    expect(task.processTaskStatusChange).toHaveBeenCalledWith('ready_for_feedback', alerts, false);
    expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith({value: task});
  });

  it('skips the celebration when the server returns a different status', () => {
    const {modal, task, dialogRef, celebration} = setup();
    modal.submissionType = 'ready_for_feedback';
    modal.onUploadSuccess({...ready, status: 'time_exceeded'});
    modal.onUploadComplete();

    expect(celebration.describe).not.toHaveBeenCalled();
    expect(dialogRef.close).toHaveBeenCalledExactlyOnceWith({value: task});
  });
});
