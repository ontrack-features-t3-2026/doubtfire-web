import {UrlMatchResult, UrlSegment} from '@angular/router';

/**
 * One route for the student dashboard with or without a task. Two separate routes made
 * Angular rebuild the dashboard whenever a task was opened or closed, which lost the
 * list's scroll position and search.
 */
export function projectDashboardMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  if (segments[0]?.path !== 'dashboard' || segments.length > 2) {
    return null;
  }
  return {
    consumed: segments,
    posParams: segments[1] ? {taskAbbreviation: segments[1]} : {},
  };
}
