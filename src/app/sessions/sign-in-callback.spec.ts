import {beforeEach, describe, expect, it, vi} from 'vitest';
import {
  consumeSignInCallback,
  hasPendingSignInCallback,
  takeSignInCallbackFromUrl,
} from './sign-in-callback';

function fakeUrl(pathname: string, search = '', hash = '') {
  const location = {pathname, search, hash};
  const history = {state: {kept: true}, replaceState: vi.fn()};
  return {location, history};
}

describe('sign-in callback', () => {
  beforeEach(() => {
    consumeSignInCallback();
  });

  it('takes the token from after the # and clears it from the address bar', () => {
    const {location, history} = fakeUrl('/sign_in', '', '#authToken=abc123&username=student_1');

    takeSignInCallbackFromUrl(location, history);

    expect(history.replaceState).toHaveBeenCalledWith({kept: true}, '', '/sign_in');
    expect(hasPendingSignInCallback()).toBe(true);
    expect(consumeSignInCallback()).toEqual({authToken: 'abc123', username: 'student_1'});
  });

  it('hands the token over only once', () => {
    const {location, history} = fakeUrl('/sign_in', '', '#authToken=abc123');

    takeSignInCallbackFromUrl(location, history);
    consumeSignInCallback();

    expect(hasPendingSignInCallback()).toBe(false);
    expect(consumeSignInCallback()).toBeNull();
  });

  it('still reads an old link with the token in the query string, and keeps other params', () => {
    const {location, history} = fakeUrl(
      '/sign_in',
      '?authToken=old456&username=atutor&isLtiLogin=true',
    );

    takeSignInCallbackFromUrl(location, history);

    expect(history.replaceState).toHaveBeenCalledWith({kept: true}, '', '/sign_in?isLtiLogin=true');
    expect(consumeSignInCallback()).toEqual({authToken: 'old456', username: 'atutor'});
  });

  it('keeps the query string when the token is after the #', () => {
    const {location, history} = fakeUrl(
      '/sign_in',
      '?returnTo=%2Fprojects%2F1',
      '#authToken=abc123&username=student_1',
    );

    takeSignInCallbackFromUrl(location, history);

    expect(history.replaceState).toHaveBeenCalledWith(
      {kept: true},
      '',
      '/sign_in?returnTo=%2Fprojects%2F1',
    );
  });

  it('decodes encoded values', () => {
    const {location, history} = fakeUrl(
      '/sign_in',
      '',
      '#authToken=a%2Bb%2Fc%3D&username=first+last',
    );

    takeSignInCallbackFromUrl(location, history);

    expect(consumeSignInCallback()).toEqual({authToken: 'a+b/c=', username: 'first last'});
  });

  it('leaves other pages and sign-in without a token alone', () => {
    for (const [pathname, search, hash] of [
      ['/home', '?authToken=abc', ''],
      ['/sign_in', '?username=student_1', ''],
      ['/sign_in', '', '#section'],
    ]) {
      const {location, history} = fakeUrl(pathname, search, hash);

      takeSignInCallbackFromUrl(location, history);

      expect(history.replaceState).not.toHaveBeenCalled();
      expect(hasPendingSignInCallback()).toBe(false);
    }
  });
});
