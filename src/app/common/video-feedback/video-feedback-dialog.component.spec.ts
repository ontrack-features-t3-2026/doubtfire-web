import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {ChangeDetectorRef} from '@angular/core';
import {MatDialogRef} from '@angular/material/dialog';
import {Observable, of, throwError} from 'rxjs';
import {Task, TaskCommentService} from 'src/app/api/models/doubtfire-model';
import {AlertService} from 'src/app/common/services/alert.service';
import {VideoFeedbackDialogComponent} from './video-feedback-dialog.component';
import {VIDEO_FEEDBACK_MAX_BYTES, VideoFeedbackRecorder} from './video-feedback-recorder';

const task = {definition: {abbreviation: 'P1.1'}} as unknown as Task;

const recording = (size = 1000) => ({
  blob: new Blob([new Uint8Array(size)], {type: 'video/webm'}),
  mimeType: 'video/webm',
  seconds: 42,
});

describe('VideoFeedbackDialogComponent', () => {
  let recorder: {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    release: ReturnType<typeof vi.fn>;
    elapsedSeconds: number;
    onStoppedExternally: () => void;
  };
  let addComment: ReturnType<typeof vi.fn>;
  let close: ReturnType<typeof vi.fn>;
  let dialog: VideoFeedbackDialogComponent;

  beforeEach(() => {
    vi.stubGlobal('URL', {createObjectURL: () => 'blob:preview', revokeObjectURL: vi.fn()});
    recorder = {
      start: vi.fn(() => Promise.resolve()),
      stop: vi.fn(() => Promise.resolve(recording())),
      release: vi.fn(),
      elapsedSeconds: 0,
      onStoppedExternally: () => undefined,
    };
    addComment = vi.fn((): Observable<unknown> => of({}));
    close = vi.fn();
    dialog = new VideoFeedbackDialogComponent(
      {task},
      {close} as unknown as MatDialogRef<VideoFeedbackDialogComponent>,
      recorder as unknown as VideoFeedbackRecorder,
      {addComment} as unknown as TaskCommentService,
      {success: vi.fn()} as unknown as AlertService,
      {markForCheck: vi.fn()} as unknown as ChangeDetectorRef,
    );
  });

  afterEach(() => {
    dialog.ngOnDestroy();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('records, previews and sends the video as a video comment', async () => {
    await dialog.start();
    expect(dialog.state).toBe('recording');

    await dialog.stop();
    expect(dialog.state).toBe('preview');
    expect(dialog.previewUrl).toBe('blob:preview');

    dialog.send();
    expect(addComment).toHaveBeenCalledWith(task, dialog.recording?.blob, 'video');
    expect(close).toHaveBeenCalled();
  });

  it('stops by itself when sharing ends or the time limit is reached', async () => {
    await dialog.start();

    recorder.onStoppedExternally();
    await Promise.resolve();
    await Promise.resolve();

    expect(recorder.stop).toHaveBeenCalled();
  });

  it('explains why recording did not start', async () => {
    recorder.start.mockRejectedValueOnce('no-microphone');

    await dialog.start();

    expect(dialog.state).toBe('ready');
    expect(dialog.error).toContain('microphone');
  });

  it('does not send a video over the size limit', async () => {
    recorder.stop.mockResolvedValueOnce(recording(VIDEO_FEEDBACK_MAX_BYTES));
    await dialog.start();
    await dialog.stop();

    dialog.send();

    expect(dialog.recordingTooLarge).toBe(true);
    expect(addComment).not.toHaveBeenCalled();
  });

  it('keeps the preview when sending fails', async () => {
    addComment.mockReturnValueOnce(throwError(() => ({error: {error: 'Server busy'}})));
    await dialog.start();
    await dialog.stop();

    dialog.send();

    expect(dialog.state).toBe('preview');
    expect(dialog.error).toContain('Server busy');
    expect(close).not.toHaveBeenCalled();
  });

  it('releases the screen and microphone when closed', () => {
    dialog.ngOnDestroy();
    expect(recorder.release).toHaveBeenCalled();
  });
});
