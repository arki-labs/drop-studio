import { useRef, useState } from 'react';
import { useMutation, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';

import { Alert, AlertDescription, AlertTitle } from '@arki/ui/alert';
import { Badge } from '@arki/ui/badge';
import { Button } from '@arki/ui/button';
import { Label } from '@arki/ui/label';
import { Textarea } from '@arki/ui/textarea';

import { ProviderSetup } from '~/components/studio/provider-setup';
import { site } from '~/config';
import { reviveAiFailure } from '~/lib/ai-failures';
import { client, orpc } from '~/lib/orpc/client';

/** Matches `briefInput` on the server; the button stays off until the brief can pass it. */
const MIN_BRIEF = 20;

export const Route = createFileRoute('/studio/')({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.query({ ...orpc.studio.provider.queryOptions(), staleTime: 0 }),
      context.queryClient.query({ ...orpc.studio.collections.queryOptions(), staleTime: 0 }),
    ]);
  },
  head: () => ({ meta: [{ title: `Studio · ${site.name}` }] }),
  component: StudioPage,
});

function StudioPage() {
  const provider = useSuspenseQuery(orpc.studio.provider.queryOptions());

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-6 py-12">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium tracking-wide text-primary uppercase">Merchant studio</p>
        <h1 className="font-serif text-4xl tracking-tight lg:text-5xl">From a brief to a shelf</h1>
        <p className="max-w-xl text-muted-foreground">
          Describe the brand. The studio drafts a small collection, you edit it, and publishing puts it in the shop.
          Every model call shows in the X-ray with its provider, tokens and cost.
        </p>
      </header>

      {provider.data.ready ? (
        <BriefForm provider={provider.data.provider} model={provider.data.model} />
      ) : (
        <ProviderSetup
          provider={provider.data.provider}
          model={provider.data.model}
          problem={provider.data.problem}
          checking={provider.isFetching}
          onCheckAgain={() => {
            void provider.refetch();
          }}
        />
      )}

      <RecentCollections />
    </div>
  );
}

function BriefForm({ provider, model }: { provider: string; model: string }) {
  const navigate = useNavigate();
  const providerQuery = useSuspenseQuery(orpc.studio.provider.queryOptions());
  const [brief, setBrief] = useState('');
  const abort = useRef<AbortController | null>(null);

  const suggest = useMutation({
    mutationFn: (text: string) => client.studio.suggest({ brief: text }),
  });

  const generate = useMutation({
    mutationFn: (text: string) => {
      abort.current = new AbortController();
      return client.studio.generate({ brief: text }, { signal: abort.current.signal });
    },
    onSuccess: ({ collectionId }) => {
      void navigate({ to: '/studio/$collectionId', params: { collectionId } });
    },
    onError: error => {
      // The provider went away between page load and the click: show the setup screen.
      if (reviveAiFailure(error)?.code === 'ai.provider_missing') void providerQuery.refetch();
    },
  });

  const ready = brief.trim().length >= MIN_BRIEF;
  const generateFailure = generate.error ? reviveAiFailure(generate.error) : undefined;
  const suggestFailure = suggest.error ? reviveAiFailure(suggest.error) : undefined;

  return (
    <section aria-labelledby="brief-heading" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <Label id="brief-heading" htmlFor="brief" className="font-serif text-2xl tracking-tight">
          Brand brief
        </Label>
        <Badge variant="secondary" className="font-mono text-xs font-normal">
          {provider} · {model}
        </Badge>
      </div>
      <Textarea
        id="brief"
        rows={6}
        value={brief}
        onChange={event => {
          setBrief(event.target.value);
        }}
        placeholder="Who the brand is, what it makes, the mood of this launch, a price range…"
        disabled={generate.isPending}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => {
            generate.mutate(brief);
          }}
          disabled={!ready || generate.isPending}
        >
          Generate collection
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            suggest.mutate(brief);
          }}
          disabled={!ready || suggest.isPending || generate.isPending}
        >
          {suggest.isPending ? 'Thinking…' : 'Suggest ideas'}
        </Button>
        {!ready && <span className="text-xs text-muted-foreground">Write at least {MIN_BRIEF} characters.</span>}
      </div>

      {generate.isPending && (
        <div role="status" className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
          <p className="text-sm text-muted-foreground">
            Drafting with {provider} · {model}.{' '}
            {provider === 'ollama' ? 'This runs on your machine and can take a minute.' : ''}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              abort.current?.abort();
            }}
          >
            Cancel
          </Button>
        </div>
      )}

      {generateFailure?.code === 'ai.generation_failed' && (
        <Alert variant="destructive">
          <AlertTitle>The draft did not come back in a usable shape</AlertTitle>
          <AlertDescription>
            <p>{generateFailure.data.reason}</p>
            <p>Nothing was saved. Small local models miss sometimes; another try usually works.</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => {
                generate.mutate(brief);
              }}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {generateFailure?.code === 'ai.call_limit_reached' && (
        <Alert variant="destructive">
          <AlertTitle>That is enough drafts for now</AlertTitle>
          <AlertDescription>
            <p>{generateFailure.message}</p>
            <p>Each account has a budget of model calls, so no one can run up the bill. Nothing was saved.</p>
          </AlertDescription>
        </Alert>
      )}

      {generateFailure?.code === 'ai.studio_busy' && (
        <Alert variant="destructive">
          <AlertTitle>The studio is busy</AlertTitle>
          <AlertDescription>
            <p>{generateFailure.message}</p>
            <p>The demo caps model calls for everyone together, to stay inside its budget. Nothing was saved.</p>
          </AlertDescription>
        </Alert>
      )}

      {suggestFailure && (
        <p role="alert" className="text-sm text-destructive">
          No ideas this time: {suggestFailure.message}
        </p>
      )}

      {suggest.data && (
        <ul aria-label="Suggestions" className="flex flex-col gap-2">
          {suggest.data.suggestions.map(suggestion => (
            <li key={suggestion.text} className="flex items-center justify-between gap-3 rounded-lg bg-muted p-3">
              <span className="text-sm">
                <span className="mr-2 text-xs tracking-wide text-muted-foreground uppercase">{suggestion.kind}</span>
                {suggestion.text}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setBrief(current => `${current.trimEnd()}\n${suggestion.text}`);
                }}
              >
                Add to brief
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RecentCollections() {
  const collections = useSuspenseQuery(orpc.studio.collections.queryOptions());
  if (collections.data.length === 0) return null;
  return (
    <section aria-labelledby="recent-heading" className="flex flex-col gap-3 border-t border-border pt-8">
      <h2 id="recent-heading" className="font-serif text-xl tracking-tight">
        Your collections
      </h2>
      <ul className="flex flex-col gap-2">
        {collections.data.map(collection => (
          <li key={collection.id}>
            <Link
              to="/studio/$collectionId"
              params={{ collectionId: collection.id }}
              className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 hover:border-foreground/40"
            >
              <span>{collection.title}</span>
              <Badge variant={collection.status === 'published' ? 'default' : 'outline'}>{collection.status}</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
