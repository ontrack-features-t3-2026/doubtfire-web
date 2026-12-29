import {describe, expect, it} from 'vitest';
import {DefaultUrlSerializer, UrlSegment} from '@angular/router';
import {routes} from './app.routes';
import {ProjectDashboardComponent} from './projects/states/dashboard/project-dashboard/project-dashboard.component';

describe('Project dashboard routing', () => {
  const projectRoutes = routes
    .find((route) => route.path === 'projects')
    ?.children?.find((route) => route.path === ':projectId')?.children;

  const dashboardRoute = projectRoutes?.find(
    (route) => route.component === ProjectDashboardComponent,
  );

  const matcher = dashboardRoute?.matcher;
  const serializer = new DefaultUrlSerializer();

  const segmentsFor = (path: string): UrlSegment[] =>
    serializer.parse(path).root.children['primary']?.segments ?? [];

  const match = (path: string) => {
    const segments = segmentsFor(path);
    return matcher(segments, null, dashboardRoute);
  };

  it('uses one route configuration for dashboard and task details', () => {
    const dashboardRoutes = projectRoutes?.filter(
      (route) => route.component === ProjectDashboardComponent,
    );

    expect(dashboardRoutes?.length).toBe(1);
    expect(matcher).toBeTypeOf('function');
  });

  it('matches the dashboard without a selected task', () => {
    const result = match('/dashboard');

    expect(result).not.toBeNull();
    expect(result?.consumed.length).toBe(1);
    expect(result?.posParams).toEqual({});
  });

  it('matches a direct task URL', () => {
    const result = match('/dashboard/1.1P');

    expect(result).not.toBeNull();
    expect(result?.consumed.length).toBe(2);
    expect(result?.posParams?.['taskAbbreviation'].path).toBe('1.1P');
  });

  it('extracts the abbreviation when switching tasks', () => {
    expect(match('/dashboard/1.1P')?.posParams?.['taskAbbreviation'].path).toBe('1.1P');

    expect(match('/dashboard/1.2P')?.posParams?.['taskAbbreviation'].path).toBe('1.2P');
  });

  it('removes the task parameter when returning to the dashboard', () => {
    expect(match('/dashboard/1.2P')?.posParams?.['taskAbbreviation']).toBeDefined();
    expect(match('/dashboard')?.posParams?.['taskAbbreviation']).toBeUndefined();
  });

  it('rejects unsupported additional dashboard segments', () => {
    expect(match('/dashboard/1.1P/extra')).toBeNull();
  });

  it('rejects an empty path', () => {
    expect(match('/')).toBeNull();
  });

  it.each(['plan', 'portfolio', 'groups', 'tutorials'])(
    'does not intercept the %s project route',
    (path) => {
      expect(match(`/${path}`)).toBeNull();

      expect(projectRoutes?.some((route) => route.path === path)).toBe(true);
    },
  );

  it('preserves the default dashboard redirect', () => {
    const redirect = projectRoutes?.find((route) => route.path === '');

    expect(redirect?.redirectTo).toBe('dashboard');
    expect(redirect?.pathMatch).toBe('full');
  });
});
