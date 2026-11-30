// After single sign-on, the API sends the browser to
// /sign_in#authToken=...&username=... with a one-time token. The part after
// the # never reaches the web server, but it is still in the address bar,
// where browser history, error reports and session replays can see it.
//
// takeSignInCallbackFromUrl() runs in main.ts before Sentry starts. It keeps
// the token in memory and removes it from the address bar. The sign-in page
// then reads it with consumeSignInCallback() and sends it to POST /api/auth.
//
// An old link may still carry the token in the query string
// (/sign_in?authToken=...), so that is read and removed too.

export interface SignInCallback {
  authToken: string;
  username?: string;
}

const CALLBACK_KEYS = ['authToken', 'username'];

let pending: SignInCallback | null = null;

export function takeSignInCallbackFromUrl(
  location: Pick<Location, 'pathname' | 'search' | 'hash'> = window.location,
  history: Pick<History, 'replaceState' | 'state'> = window.history,
): void {
  if (location.pathname !== '/sign_in') {
    return;
  }

  const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
  const queryParams = new URLSearchParams(location.search);
  const source = hashParams.has('authToken')
    ? hashParams
    : queryParams.has('authToken')
      ? queryParams
      : null;

  if (source === null) {
    return;
  }

  pending = {
    authToken: source.get('authToken'),
    username: source.get('username') || undefined,
  };

  for (const key of CALLBACK_KEYS) {
    source.delete(key);
  }

  const search = queryParams.toString();
  const hash = hashParams.toString();
  history.replaceState(
    history.state,
    '',
    `${location.pathname}${search ? `?${search}` : ''}${hash ? `#${hash}` : ''}`,
  );
}

export function hasPendingSignInCallback(): boolean {
  return pending !== null;
}

// Returns the callback once, then forgets it, so the token isn't kept around.
export function consumeSignInCallback(): SignInCallback | null {
  const callback = pending;
  pending = null;
  return callback;
}
