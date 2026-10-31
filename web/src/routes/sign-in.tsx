import type { SubmitEvent } from 'react';
import { useState } from 'react';
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { z } from 'zod';

import { emailSchema } from '@arki/auth/zod';
import { Alert, AlertDescription } from '@arki/ui/alert';
import { Button } from '@arki/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@arki/ui/card';
import { Input } from '@arki/ui/input';
import { Label } from '@arki/ui/label';
import { authSearchSchema, DEFAULT_AFTER_SIGN_IN } from '@drop-studio/backend/auth/redirect';

import { site } from '~/config';
import { authClient } from '~/lib/auth/client';
import { getSessionFn } from '~/lib/auth/session';

const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Enter your password.') });

export const Route = createFileRoute('/sign-in')({
  validateSearch: authSearchSchema,
  beforeLoad: async ({ search }) => {
    if (await getSessionFn()) redirect({ href: search.redirect ?? DEFAULT_AFTER_SIGN_IN, throw: true });
  },
  head: () => ({ meta: [{ title: `Sign in · ${site.name}` }] }),
  component: SignInPage,
});

/**
 * A plain form on the auth client. `SignInForm` from `@arki/auth/react` would
 * fit, but its `createSignInHandlers` does not accept this client under
 * `exactOptionalPropertyTypes` (docs/lib-gaps.md).
 */
function SignInPage() {
  const { redirect: target } = Route.useSearch();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({ email: form.get('email'), password: form.get('password') });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the form.');
      return;
    }
    setPending(true);
    setError(null);
    const result = await authClient.signIn.email(parsed.data);
    if (result.error) {
      setPending(false);
      setError(result.error.message ?? 'That email and password do not match an account.');
      return;
    }
    // A full page load, so the server renders the studio with the new session.
    window.location.assign(target ?? DEFAULT_AFTER_SIGN_IN);
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-primary uppercase">Merchant studio</p>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>The studio drafts and publishes collections for your shop.</CardDescription>
        </CardHeader>
        <form onSubmit={event => void onSubmit(event)} noValidate>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="sign-in-email">Email</Label>
              <Input
                id="sign-in-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                disabled={pending}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sign-in-password">Password</Label>
              <Input
                id="sign-in-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                disabled={pending}
              />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter className="flex flex-col items-stretch gap-4 pt-6">
            <Button type="submit" disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
            </Button>
            <p className="text-sm text-muted-foreground">
              New here?{' '}
              <Link
                to="/sign-up"
                search={{ redirect: target }}
                className="text-foreground underline underline-offset-4"
              >
                Create an account
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
