import { getBootedApp } from '../core/context';

/**
 * Serves `/api/auth/*`. The sign-in and sign-up limits count per client
 * address. With `CLIENT_IP_HEADER` set, the engine reads only that header,
 * which the proxy writes. Without it (local runs only: production refuses to
 * boot, see `unit.ts`) `@arki/auth` trusts no request header, a forged
 * `x-forwarded-for` included: it keys on the socket address, else on the
 * target account, and sign-up shares one key.
 */
export async function handleAuthRequest(request: Request): Promise<Response> {
  const { auth } = (await getBootedApp()).services;
  return auth.handler(request);
}
