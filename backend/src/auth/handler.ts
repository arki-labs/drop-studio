import { getBootedApp } from '../core/context';
import { env } from '../env';

/**
 * The header the engine reads the client address from when no proxy header
 * is configured. Any caller can write it, so it is never passed through.
 */
const UNTRUSTED_CLIENT_IP_HEADER = 'x-forwarded-for';

/**
 * Serves `/api/auth/*`. The sign-in and sign-up limits count per client
 * address, and the engine only sees headers (a Fetch request carries no
 * socket address). With `CLIENT_IP_HEADER` set, the engine reads only that
 * header, which the proxy writes. Without it (local runs only: production
 * refuses to boot, see `unit.ts`) the caller-set `x-forwarded-for` is dropped
 * here, so every caller shares one budget and a forged header buys nothing.
 */
export async function handleAuthRequest(request: Request): Promise<Response> {
  const { auth } = (await getBootedApp()).services;
  if (env.CLIENT_IP_HEADER !== undefined || !request.headers.has(UNTRUSTED_CLIENT_IP_HEADER)) {
    return auth.handler(request);
  }
  const headers = new Headers(request.headers);
  headers.delete(UNTRUSTED_CLIENT_IP_HEADER);
  return auth.handler(new Request(request, { headers }));
}
