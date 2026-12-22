import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Inject,
  OnDestroy,
} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {Task, TaskCommentService} from 'src/app/api/models/doubtfire-model';
import {AlertService} from 'src/app/common/services/alert.service';
import {
  VIDEO_FEEDBACK_MAX_BYTES,
  VIDEO_FEEDBACK_MAX_SECONDS,
  VideoFeedbackError,
  VideoFeedbackRecorder,
  VideoFeedbackRecording,
} from './video-feedback-recorder';

export interface VideoFeedbackDialogData {
  task: Task;
}

type DialogState = 'ready' | 'starting' | 'recording' | 'preview' | 'sending';

const ERROR_MESSAGES: Record<VideoFeedbackError, string> = {
  'unsupported':
    'This browser can’t record video. Try a recent desktop Chrome, Edge, Firefox or Safari.',
  'permission-denied': 'Screen sharing was cancelled or blocked, so nothing was recorded.',
  'no-microphone':
    'The microphone was blocked or not found. Allow it in your browser and try again.',
};

/**
 * Lets staff record their screen and voice while they go through a submission, preview the
 * video, and send it as a feedback comment on the task.
 */
@Component({
  selector: 'f-video-feedback-dialog',
  templateUrl: './video-feedback-dialog.component.html',
  styleUrls: ['./video-feedback-dialog.component.scss'],
  providers: [VideoFeedbackRecorder],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class VideoFeedbackDialogComponent implements OnDestroy {
  public readonly maxMinutes = VIDEO_FEEDBACK_MAX_SECONDS / 60;
  public state: DialogState = 'ready';
  public error: string | null = null;
  public elapsedSeconds = 0;
  public recording: VideoFeedbackRecording | null = null;
  public previewUrl: string | null = null;
  private ticker: ReturnType<typeof setInterval> | null = null;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: VideoFeedbackDialogData,
    private dialogRef: MatDialogRef<VideoFeedbackDialogComponent>,
    private recorder: VideoFeedbackRecorder,
    private taskCommentService: TaskCommentService,
    private alerts: AlertService,
    private changeDetector: ChangeDetectorRef,
  ) {
    this.recorder.onStoppedExternally = () => void this.stop();
  }

  public get remainingSeconds(): number {
    return Math.max(VIDEO_FEEDBACK_MAX_SECONDS - this.elapsedSeconds, 0);
  }

  /** True in the last 30 seconds, to warn before the recording stops by itself. */
  public get nearLimit(): boolean {
    return this.state === 'recording' && this.remainingSeconds <= 30;
  }

  public get recordingTooLarge(): boolean {
    return (this.recording?.blob.size ?? 0) >= VIDEO_FEEDBACK_MAX_BYTES;
  }

  public async start(): Promise<void> {
    this.discardRecording();
    this.error = null;
    this.state = 'starting';
    try {
      await this.recorder.start();
      this.state = 'recording';
      this.elapsedSeconds = 0;
      this.ticker = setInterval(() => {
        this.elapsedSeconds = this.recorder.elapsedSeconds;
        this.changeDetector.markForCheck();
      }, 1000);
    } catch (reason) {
      this.state = 'ready';
      this.error = ERROR_MESSAGES[reason as VideoFeedbackError] ?? ERROR_MESSAGES.unsupported;
    }
    this.changeDetector.markForCheck();
  }

  public async stop(): Promise<void> {
    if (this.state !== 'recording') {
      return;
    }
    this.stopTicker();
    this.recording = await this.recorder.stop();
    this.previewUrl = URL.createObjectURL(this.recording.blob);
    this.state = 'preview';
    this.changeDetector.markForCheck();
  }

  public send(): void {
    if (!this.recording || this.recordingTooLarge || this.state === 'sending') {
      return;
    }
    this.state = 'sending';
    this.taskCommentService.addComment(this.data.task, this.recording.blob, 'video').subscribe({
      next: () => {
        this.alerts.success('Video feedback sent', 2000);
        this.close();
      },
      error: (failure: {error?: {error?: string}; message?: string}) => {
        this.state = 'preview';
        this.error =
          `The video wasn’t sent. ${failure?.error?.error ?? failure?.message ?? ''}`.trim();
        this.changeDetector.markForCheck();
      },
    });
  }

  public close(): void {
    this.dialogRef.close();
  }

  public formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
  }

  public formatMegabytes(bytes: number): string {
    return `${(bytes / 1_000_000).toFixed(1)} MB`;
  }

  ngOnDestroy(): void {
    this.stopTicker();
    this.recorder.release();
    this.discardRecording();
  }

  private stopTicker(): void {
    if (this.ticker) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }

  private discardRecording(): void {
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
    }
    this.previewUrl = null;
    this.recording = null;
  }
}
