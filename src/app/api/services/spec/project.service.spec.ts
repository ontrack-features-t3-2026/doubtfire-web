import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {HttpClient, provideHttpClient} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import API_URL from 'src/app/config/constants/apiUrl';
import {ProjectService} from '../project.service';

describe('ProjectService dashboard requests', () => {
  let service: ProjectService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = new ProjectService(
      TestBed.inject(HttpClient),
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it.each([false, true])(
    'requests dashboard projects with include_inactive=%s',
    (includeInactive) => {
      let result: unknown;

      service.fetchDashboardProjects(includeInactive).subscribe(
        (projects) => (result = projects),
      );

      const request = httpMock.expectOne(
        (req) =>
          req.url.replace(/\/$/, '') ===
          `${API_URL}/dashboard/projects`,
      );

      expect(request.request.method).toBe('GET');
      expect(request.request.params.get('include_inactive'))
        .toBe(String(includeInactive));

      request.flush([]);

      expect(result).toEqual([]);
    },
  );

  it('propagates dashboard request failures', () => {
    let error: unknown;

    service.fetchDashboardProjects(false).subscribe({
      error: (value) => (error = value),
    });

    const request = httpMock.expectOne(
      (req) =>
        req.url.replace(/\/$/, '') ===
        `${API_URL}/dashboard/projects`,
    );

    request.flush(
      {message: 'Unavailable'},
      {status: 503, statusText: 'Service Unavailable'},
    );

    expect(error).toBeDefined();
  });
});
