import { createFileRoute, Link, redirect } from '@tanstack/react-router';

import { createSignInHandlers, SignInForm } from '@arki/auth/react';
import { authDefinition } from '@drop-studio/backend/auth/definition';
import { authSearchSchema, DEFAULT_AFTER_SIGN_IN } from '@drop-studio/backend/auth/redirect';

import { site } from '~/config';
import { authClient } from '~/lib/auth/client';
import { getSessionFn } from '~/lib/auth/session';

export const Route = createFileRoute('/sign-in')({
  validateSearch: authSearchSchema,
  beforeLoad: async ({ search }) => {
    if (await getSessionFn()) redirect({ href: search.redirect ?? DEFAULT_AFTER_SIGN_IN, throw: true });
  },
  head: () => ({ meta: [{ title: `Sign in · ${site.name}` }] }),
  component: SignInPage,
});

/**
 * The library's sign-in form on the auth client. A good sign-in loads the
 * target page in full, so the server renders it with the new session.
 */
function SignInPage() {
  const { redirect: target } = Route.useSearch();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-primary uppercase">Merchant studio</p>
      <SignInForm
        definition={authDefinition}
        handlers={createSignInHandlers(authClient, { redirectTo: target ?? DEFAULT_AFTER_SIGN_IN })}
        localization={{ description: 'The studio drafts and publishes collections for your shop.' }}
        footer={
          <>
            New here?{' '}
            <Link to="/sign-up" search={{ redirect: target }} className="text-foreground underline underline-offset-4">
              Create an account
            </Link>
          </>
        }
      />
    </div>
  );
}
