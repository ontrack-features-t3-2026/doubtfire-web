import {beforeEach, describe, expect, it, vi} from 'vitest';
import {HttpClient} from '@angular/common/http';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, Router} from '@angular/router';
import {of} from 'rxjs';
import {AuthenticationService} from 'src/app/api/services/authentication.service';
import {UserService} from 'src/app/api/services/user.service';
import {AlertService} from 'src/app/common/services/alert.service';
import {DoubtfireConstants} from 'src/app/config/constants/doubtfire-constants';
import {GlobalStateService} from 'src/app/projects/states/index/global-state.service';
import {takeSignInCallbackFromUrl} from 'src/app/sessions/sign-in-callback';
import {SignInComponent} from './sign-in.component';

const emptyProvider = {};

describe('SignInComponent', () => {
  let component: SignInComponent;
  let fixture: ComponentFixture<SignInComponent>;
  let authenticationService: {
    signIn: ReturnType<typeof vi.fn>;
    afterAuthCall: ReturnType<typeof vi.fn>;
  };
  let router: {navigate: ReturnType<typeof vi.fn>};
  let globalState: {onLoad: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    authenticationService = {
      signIn: vi.fn(() => of(undefined)),
      afterAuthCall: vi.fn(),
    };
    router = {navigate: vi.fn()};
    globalState = {onLoad: vi.fn()};

    await TestBed.configureTestingModule({
      declarations: [SignInComponent],
      providers: [
        {provide: AuthenticationService, useValue: authenticationService},
        {provide: UserService, useValue: emptyProvider},
        {provide: Router, useValue: router},
        {provide: ActivatedRoute, useValue: emptyProvider},
        {provide: DoubtfireConstants, useValue: emptyProvider},
        {provide: HttpClient, useValue: emptyProvider},
        {provide: GlobalStateService, useValue: globalState},
        {provide: AlertService, useValue: emptyProvider},
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(SignInComponent, {set: {template: ''}})
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SignInComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('signs in with the one-time token from after the #, which is gone from the address bar', () => {
    const originalUrl = window.location.href;
    try {
      window.history.replaceState({}, '', '/sign_in#authToken=one-time-token&username=user');

      // main.ts does this before Angular starts
      takeSignInCallbackFromUrl();
      component.ngOnInit();

      expect(component.authToken).toBe('one-time-token');
      expect(component.username).toBe('user');
      expect(window.location.pathname + window.location.search + window.location.hash).toBe(
        '/sign_in',
      );
    } finally {
      window.history.replaceState({}, '', originalUrl);
    }
  });

  it('still signs in from an old link with the token in the query string', () => {
    const originalUrl = window.location.href;
    try {
      window.history.replaceState({}, '', '/sign_in?authToken=one-time-token&username=user');

      takeSignInCallbackFromUrl();
      component.ngOnInit();

      expect(component.authToken).toBe('one-time-token');
      expect(window.location.pathname + window.location.search).toBe('/sign_in');
    } finally {
      window.history.replaceState({}, '', originalUrl);
    }
  });

  it('uses the cookie-backed LTI session without propagating an ltik', () => {
    const credentials = {
      auth_token: 'one-time-token',
      username: 'user',
      remember: true,
    };
    component.isLtiLogin = true;

    component.signIn(credentials);

    expect(authenticationService.signIn).toHaveBeenCalledWith(credentials);
    expect(router.navigate).toHaveBeenCalledWith(['/lti'], {replaceUrl: true});
    expect(sessionStorage.getItem('ltiLaunch')).toBe('true');
    sessionStorage.removeItem('ltiLaunch');
  });
});
