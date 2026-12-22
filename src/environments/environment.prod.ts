export const environment = {
  // Turn on once the API stores video comments (doubtfire-api feat/video-feedback-api).
  // Until then the API would save a screen recording as an audio-only comment.
  videoFeedback: false,
  production: true,
  sentryDsn: '${SENTRY_DSN}',
  sentryRelease: '${SENTRY_RELEASE}',
  sentryDist: '${SENTRY_DIST}',
};
