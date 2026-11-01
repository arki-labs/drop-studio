import { createFileRoute, redirect } from '@tanstack/react-router';

import { createRequireAuth } from '@arki/auth/tanstack-start';

import { getSessionFn } from '~/lib/auth/session';

/**
 * The studio is for signed-in merchants. A guest goes to sign-in and comes
 * back here afterwards. The server refuses guests too; this only spares them
 * a page of errors.
 */
export const Route = createFileRoute('/studio')({
  beforeLoad: async ({ location }): Promise<void> => {
    // `location.href` is this page's path and query; the sign-in search keeps it
    // only when it is a page on this site (`authSearchSchema`).
    const requireAuth = createRequireAuth(getSessionFn, () =>
      redirect({ to: '/sign-in', search: { redirect: location.href } }),
    );
    await requireAuth();
  },
});
