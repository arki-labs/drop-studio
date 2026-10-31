import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';

import { getBootedApp } from '@drop-studio/backend/api';

/**
 * Who is signed in, read on the server from this request's session cookie
 * (a server function, so it works during SSR too). Only what the header shows
 * crosses to the browser; `null` for a guest.
 */
export const getSessionFn = createServerFn({ method: 'GET' }).handler(async () => {
  const { auth } = (await getBootedApp()).services;
  const principal = await auth.principal(getRequest().headers);
  return principal === null ? null : { name: principal.user.name, email: principal.user.email };
});

export type Session = Awaited<ReturnType<typeof getSessionFn>>;

/** The header's view of the session. Sign-in and sign-out reload the page, which refreshes it. */
export const sessionQueryOptions = () => queryOptions({ queryKey: ['session'], queryFn: () => getSessionFn() });
