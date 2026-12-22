import {environment} from 'src/environments/environment';
import {Injectable} from '@angular/core';

/** Longest video feedback a tutor can record. */
export const VIDEO_FEEDBACK_MAX_SECONDS = 5 * 60;

/** Matches the API's comment attachment limit (exclusive). */
export const VIDEO_FEEDBACK_MAX_BYTES = 30_000_000;

/**
 * Bit rates chosen so five minutes stays under the 30 MB limit:
 * (700 000 + 64 000) bits/s × 300 s ≈ 28.7 MB.
 */
export const VIDEO_FEEDBACK_VIDEO_BITS_PER_SECOND = 700_000;
export const VIDEO_FEEDBACK_AUDIO_BITS_PER_SECOND = 64_000;

/**
 * Formats in order of preference. MP4 plays on every browser, including iPhones, so it is
 * used where the browser can record it; WebM is the fallback for browsers that can't.
 */
export const VIDEO_FEEDBACK_MIME_TYPES = [
  'video/mp4;codecs=avc1,mp4a',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export interface VideoFeedbackRecording {
  blob: Blob;
  mimeType: string;
  seconds: number;
}

/** Why a recording could not start or stopped early. */
export type VideoFeedbackError = 'unsupported' | 'permission-denied' | 'no-microphone';

/** Picks the first format this browser can record, or null when none of them work. */
export function pickVideoFeedbackMimeType(
  isTypeSupported: (type: string) => boolean,
): string | null {
  return VIDEO_FEEDBACK_MIME_TYPES.find((type) => isTypeSupported(type)) ?? null;
}

/** File extension for a recorded format, used for the uploaded file name. */
export function videoFeedbackExtension(mimeType: string): 'mp4' | 'webm' {
  return mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
}

/**
 * Records the tutor's screen (one tab, window or screen they choose) together with their
 * microphone. Screen sharing only exists in desktop browsers on secure origins, so callers
 * should check `isSupported` before offering it.
 */
@Injectable()
export class VideoFeedbackRecorder {
  private recorder: MediaRecorder | null = null;
  private streams: MediaStream[] = [];
  private chunks: Blob[] = [];
  private startedAt = 0;
  private limitTimer: ReturnType<typeof setTimeout> | null = null;

  /** Called when sharing ends from the browser's own "Stop sharing" bar, or at the time limit. */
  public onStoppedExternally: () => void = () => undefined;

  public static get isSupported(): boolean {
    return (
      typeof MediaRecorder !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices?.getDisplayMedia &&
      !!navigator.mediaDevices?.getUserMedia &&
      pickVideoFeedbackMimeType((type) => MediaRecorder.isTypeSupported(type)) !== null
    );
  }

  /** Offered only when switched on in the environment and the browser can record the screen. */
  public static get isAvailable(): boolean {
    return environment.videoFeedback && VideoFeedbackRecorder.isSupported;
  }

  public get isRecording(): boolean {
    return this.recorder?.state === 'recording';
  }

  /** Asks for the screen and microphone, then starts recording. */
  public async start(): Promise<void> {
    const mimeType = pickVideoFeedbackMimeType((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      throw 'unsupported' as VideoFeedbackError;
    }

    let screen: MediaStream;
    try {
      screen = await navigator.mediaDevices.getDisplayMedia({video: {frameRate: 15}, audio: false});
    } catch {
      throw 'permission-denied' as VideoFeedbackError;
    }

    let microphone: MediaStream;
    try {
      microphone = await navigator.mediaDevices.getUserMedia({audio: true});
    } catch {
      screen.getTracks().forEach((track) => track.stop());
      throw 'no-microphone' as VideoFeedbackError;
    }

    this.streams = [screen, microphone];
    const combined = new MediaStream([...screen.getVideoTracks(), ...microphone.getAudioTracks()]);

    // The browser's "Stop sharing" button ends the video track: treat it as stopping.
    screen.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (this.isRecording) {
        this.onStoppedExternally();
      }
    });

    this.chunks = [];
    this.recorder = new MediaRecorder(combined, {
      mimeType,
      videoBitsPerSecond: VIDEO_FEEDBACK_VIDEO_BITS_PER_SECOND,
      audioBitsPerSecond: VIDEO_FEEDBACK_AUDIO_BITS_PER_SECOND,
    });
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };
    this.recorder.start(1000);
    this.startedAt = Date.now();
    this.limitTimer = setTimeout(
      () => this.onStoppedExternally(),
      VIDEO_FEEDBACK_MAX_SECONDS * 1000,
    );
  }

  /** Seconds since recording started. */
  public get elapsedSeconds(): number {
    return this.startedAt ? Math.floor((Date.now() - this.startedAt) / 1000) : 0;
  }

  /** Stops recording and returns the video. */
  public stop(): Promise<VideoFeedbackRecording> {
    const recorder = this.recorder;
    const seconds = Math.min(this.elapsedSeconds, VIDEO_FEEDBACK_MAX_SECONDS);
    if (!recorder) {
      return Promise.reject('unsupported' as VideoFeedbackError);
    }

    return new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(this.chunks, {type: recorder.mimeType});
        this.release();
        resolve({blob, mimeType: recorder.mimeType, seconds});
      };
      if (recorder.state === 'inactive') {
        recorder.onstop(new Event('stop'));
      } else {
        recorder.stop();
      }
    });
  }

  /** Stops every track and timer, so the browser's sharing and microphone indicators go away. */
  public release(): void {
    if (this.limitTimer) {
      clearTimeout(this.limitTimer);
      this.limitTimer = null;
    }
    this.streams.forEach((stream) => stream.getTracks().forEach((track) => track.stop()));
    this.streams = [];
    this.recorder = null;
    this.startedAt = 0;
  }
}
