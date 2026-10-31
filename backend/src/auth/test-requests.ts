import { env } from '../env';

/** What a browser sends to `/api/auth/*`: the auth checks the origin on every POST. For tests. */
export function authRequest(
  path: string,
  init: { headers?: ConstructorParameters<typeof Headers>[0]; body?: unknown } = {},
): Request {
  const headers = new Headers(init.headers);
  headers.set('origin', env.APP_URL);
  headers.set('content-type', 'application/json');
  return new Request(new URL(`/api/auth${path}`, env.APP_URL), {
    method: 'POST',
    headers,
    body: JSON.stringify(init.body ?? {}),
  });
}

/** The `Cookie` header a browser would send back after this response. For tests. */
export const cookiesFrom = (response: Response): Headers =>
  new Headers({
    cookie: response.headers
      .getSetCookie()
      .map(cookie => cookie.split(';')[0])
      .join('; '),
  });

/** A sign-up request for `email`, with any extra headers (a client address). For tests. */
export const signUpRequest = (email: string, headers?: ConstructorParameters<typeof Headers>[0]): Request =>
  authRequest('/sign-up/email', {
    ...(headers !== undefined && { headers }),
    body: { name: 'Merchant', email, password: 'a long enough password' },
  });
