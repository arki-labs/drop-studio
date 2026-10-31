import type { SubmitEvent } from 'react';
import { useState } from 'react';
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { z } from 'zod';

import { PASSWORD_MIN_LENGTH } from '@arki/auth';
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

/** The same rules the server applies, checked before the request so the merchant sees them at once. */
const signUpSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(80),
  email: emailSchema,
  password: z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${String(PASSWORD_MIN_LENGTH)} characters.`),
});

export const Route = createFileRoute('/sign-up')({
  validateSearch: authSearchSchema,
  beforeLoad: async ({ search }) => {
    if (await getSessionFn()) redirect({ href: search.redirect ?? DEFAULT_AFTER_SIGN_IN, throw: true });
  },
  head: () => ({ meta: [{ title: `Create an account · ${site.name}` }] }),
  component: SignUpPage,
});

function SignUpPage() {
  const { redirect: target } = Route.useSearch();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: form.get('name'),
      email: form.get('email'),
      password: form.get('password'),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the form.');
      return;
    }
    setPending(true);
    setError(null);
    const result = await authClient.signUp.email(parsed.data);
    if (result.error) {
      setPending(false);
      setError(result.error.message ?? 'The account could not be created. Try again.');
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
          <CardTitle className="text-2xl">Create an account</CardTitle>
          <CardDescription>One account per merchant. Your collections are yours alone.</CardDescription>
        </CardHeader>
        <form onSubmit={event => void onSubmit(event)} noValidate>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="sign-up-name">Name</Label>
              <Input id="sign-up-name" name="name" autoComplete="name" required disabled={pending} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sign-up-email">Email</Label>
              <Input
                id="sign-up-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                disabled={pending}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sign-up-password">Password</Label>
              <Input
                id="sign-up-password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={PASSWORD_MIN_LENGTH}
                required
                disabled={pending}
              />
              <p className="text-xs text-muted-foreground">At least {PASSWORD_MIN_LENGTH} characters.</p>
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter className="flex flex-col items-stretch gap-4 pt-6">
            <Button type="submit" disabled={pending}>
              {pending ? 'Creating your account…' : 'Create account'}
            </Button>
            <p className="text-sm text-muted-foreground">
              Already have one?{' '}
              <Link
                to="/sign-in"
                search={{ redirect: target }}
                className="text-foreground underline underline-offset-4"
              >
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
