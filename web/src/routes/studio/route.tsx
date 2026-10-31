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
    // `href`, not `to` + `search`: a typed search does not fit `createRequireAuth`'s
    // redirect type under `exactOptionalPropertyTypes` (docs/lib-gaps.md).
    const requireAuth = createRequireAuth(getSessionFn, () =>
      redirect({ href: `/sign-in?${new URLSearchParams({ redirect: location.href }).toString()}` }),
    );
    await requireAuth();
  },
});
