import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';

import { Button } from '@arki/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@arki/ui/card';

import { site } from '~/config';
import { authClient } from '~/lib/auth/client';
import { sessionQueryOptions } from '~/lib/auth/session';

export const Route = createFileRoute('/sign-out')({
  loader: ({ context }) => context.queryClient.query(sessionQueryOptions()),
  head: () => ({ meta: [{ title: `Sign out · ${site.name}` }] }),
  component: SignOutPage,
});

function SignOutPage() {
  const session = useSuspenseQuery(sessionQueryOptions());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signOut = async () => {
    setPending(true);
    const result = await authClient.signOut();
    if (result.error) {
      setPending(false);
      setError(result.error.message ?? 'Signing out failed. Try again.');
      return;
    }
    // A full page load, so nothing from the signed-in session stays on screen.
    window.location.assign('/sign-out');
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-primary uppercase">Merchant studio</p>
      {session.data ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Sign out</CardTitle>
            <CardDescription>You are signed in as {session.data.email}.</CardDescription>
          </CardHeader>
          {error && (
            <CardContent>
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            </CardContent>
          )}
          <CardFooter className="pt-6">
            <Button onClick={() => void signOut()} disabled={pending}>
              {pending ? 'Signing out…' : 'Sign out'}
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">You are signed out</CardTitle>
            <CardDescription>The shop is still open. Sign in again to use the studio.</CardDescription>
          </CardHeader>
          <CardFooter className="flex gap-2 pt-6">
            <Button asChild>
              <Link to="/sign-in">Sign in</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/shop">Back to the shop</Link>
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
