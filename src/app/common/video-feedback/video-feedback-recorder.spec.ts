import {environment} from 'src/environments/environment';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  VIDEO_FEEDBACK_AUDIO_BITS_PER_SECOND,
  VIDEO_FEEDBACK_MAX_BYTES,
  VIDEO_FEEDBACK_MAX_SECONDS,
  VIDEO_FEEDBACK_VIDEO_BITS_PER_SECOND,
  VideoFeedbackRecorder,
  pickVideoFeedbackMimeType,
  videoFeedbackExtension,
} from './video-feedback-recorder';

describe('video feedback recording', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('prefers MP4, which every browser can play, and falls back to WebM', () => {
    expect(pickVideoFeedbackMimeType(() => true)).toBe('video/mp4;codecs=avc1,mp4a');
    expect(pickVideoFeedbackMimeType((type) => type.startsWith('video/webm'))).toBe(
      'video/webm;codecs=vp9,opus',
    );
    expect(pickVideoFeedbackMimeType(() => false)).toBeNull();
  });

  it('names files by format', () => {
    expect(videoFeedbackExtension('video/mp4;codecs=avc1,mp4a')).toBe('mp4');
    expect(videoFeedbackExtension('video/webm;codecs=vp8,opus')).toBe('webm');
  });

  it('keeps the longest recording under the upload limit', () => {
    const bytes =
      ((VIDEO_FEEDBACK_VIDEO_BITS_PER_SECOND + VIDEO_FEEDBACK_AUDIO_BITS_PER_SECOND) *
        VIDEO_FEEDBACK_MAX_SECONDS) /
      8;
    expect(bytes).toBeLessThan(VIDEO_FEEDBACK_MAX_BYTES);
  });

  it('is not offered where the browser cannot record the screen', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    expect(VideoFeedbackRecorder.isSupported).toBe(false);
  });

  it('stays off until the environment switches video feedback on', () => {
    vi.stubGlobal('MediaRecorder', {isTypeSupported: () => true});
    vi.stubGlobal('navigator', {mediaDevices: {getDisplayMedia: vi.fn(), getUserMedia: vi.fn()}});
    const original = environment.videoFeedback;

    try {
      environment.videoFeedback = false;
      expect(VideoFeedbackRecorder.isAvailable).toBe(false);
      environment.videoFeedback = true;
      expect(VideoFeedbackRecorder.isAvailable).toBe(true);
    } finally {
      environment.videoFeedback = original;
    }
  });

  it('reports a cancelled screen share as permission denied', async () => {
    vi.stubGlobal('MediaRecorder', {isTypeSupported: () => true});
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getDisplayMedia: () => Promise.reject(new Error('NotAllowedError')),
        getUserMedia: vi.fn(),
      },
    });

    await expect(new VideoFeedbackRecorder().start()).rejects.toBe('permission-denied');
  });

  it('stops screen sharing when the microphone is blocked', async () => {
    const stopScreen = vi.fn();
    vi.stubGlobal('MediaRecorder', {isTypeSupported: () => true});
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getDisplayMedia: () => Promise.resolve({getTracks: () => [{stop: stopScreen}]}),
        getUserMedia: () => Promise.reject(new Error('NotAllowedError')),
      },
    });

    await expect(new VideoFeedbackRecorder().start()).rejects.toBe('no-microphone');
    expect(stopScreen).toHaveBeenCalled();
  });
});
