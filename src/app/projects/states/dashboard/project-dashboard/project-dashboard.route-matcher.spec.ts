import {describe, expect, it} from 'vitest';
import {UrlSegment} from '@angular/router';
import {projectDashboardMatcher} from './project-dashboard.route-matcher';

const segments = (...paths: string[]) => paths.map((path) => new UrlSegment(path, {}));

describe('projectDashboardMatcher', () => {
  it('matches the dashboard without a task', () => {
    const result = projectDashboardMatcher(segments('dashboard'));
    expect(result?.consumed.map((s) => s.path)).toEqual(['dashboard']);
    expect(result?.posParams).toEqual({});
  });

  it('matches the dashboard with a task and passes its abbreviation', () => {
    const result = projectDashboardMatcher(segments('dashboard', '1.1P'));
    expect(result?.consumed.map((s) => s.path)).toEqual(['dashboard', '1.1P']);
    expect(result?.posParams?.['taskAbbreviation'].path).toBe('1.1P');
  });

  it('does not match other project pages or longer paths', () => {
    expect(projectDashboardMatcher(segments('plan'))).toBeNull();
    expect(projectDashboardMatcher(segments('dashboard', '1.1P', 'extra'))).toBeNull();
    expect(projectDashboardMatcher([])).toBeNull();
  });
});
