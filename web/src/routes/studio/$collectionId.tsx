import { useState } from 'react';
import { ORPCError } from '@orpc/client';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';

import { Badge } from '@arki/ui/badge';
import { Button } from '@arki/ui/button';
import { Input } from '@arki/ui/input';
import { Label } from '@arki/ui/label';
import { Textarea } from '@arki/ui/textarea';
import { collectionIdKind } from '@drop-studio/backend/studio/ids';

import { site } from '~/config';
import { formatPrice, titleCase } from '~/lib/format';
import { client, orpc } from '~/lib/orpc/client';

export const Route = createFileRoute('/studio/$collectionId')({
  loader: async ({ context, params }) => {
    const { collectionId } = params;
    // A URL is outside input: an id the schema refuses names no collection.
    if (!collectionIdKind.is(collectionId)) throw notFound();
    try {
      await context.queryClient.query({
        ...orpc.studio.collection.queryOptions({ input: { collectionId } }),
        staleTime: 0,
      });
    } catch (error) {
      if (
        error instanceof ORPCError &&
        (error.code === 'studio.collection_not_found' || error.code === 'BAD_REQUEST')
      ) {
        throw notFound();
      }
      throw error;
    }
    return { collectionId };
  },
  head: () => ({ meta: [{ title: `Draft collection · ${site.name}` }] }),
  component: CollectionPage,
});

type DraftProduct = Awaited<ReturnType<typeof client.studio.collection>>['products'][number];

function CollectionPage() {
  const { collectionId } = Route.useLoaderData();
  const queryClient = useQueryClient();
  const collection = useSuspenseQuery(orpc.studio.collection.queryOptions({ input: { collectionId } }));
  const [products, setProducts] = useState<DraftProduct[]>(collection.data.products);

  const publish = useMutation({
    mutationFn: () => client.studio.publish({ collectionId, products }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orpc.catalog.key() }),
        queryClient.invalidateQueries({ queryKey: orpc.studio.key() }),
      ]);
    },
  });

  const published = collection.data.status === 'published' || publish.isSuccess;
  const update = (index: number, patch: Partial<DraftProduct>) => {
    setProducts(current => current.map((product, i) => (i === index ? { ...product, ...patch } : product)));
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-3">
        <Link to="/studio" className="text-sm text-muted-foreground hover:text-foreground">
          ← Studio
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-4xl tracking-tight">{collection.data.title}</h1>
          <Badge variant={published ? 'default' : 'outline'}>{published ? 'published' : 'draft'}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Drafted by {collection.data.provider} · {collection.data.model}. Edit anything, then publish.
        </p>
      </header>

      {published ? (
        <section role="status" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
          <p className="font-serif text-2xl">On the shelf.</p>
          <p className="text-sm text-muted-foreground">
            {products.length} products are now in the shop. The X-ray shows the publish step and its SQL.
          </p>
          <div>
            <Button asChild>
              <Link to="/shop">Open the shop</Link>
            </Button>
          </div>
        </section>
      ) : (
        <>
          <ol className="flex flex-col gap-6">
            {products.map((product, index) => (
              <li key={index} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                <p className="text-xs tracking-wide text-muted-foreground uppercase">
                  {titleCase(product.category)} · {product.material} · {product.colorway}
                </p>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
                  <Field label="Name" id={`name-${index}`}>
                    <Input
                      id={`name-${index}`}
                      value={product.name}
                      onChange={event => {
                        update(index, { name: event.target.value });
                      }}
                    />
                  </Field>
                  <Field label="Price (EUR)" id={`price-${index}`}>
                    <Input
                      id={`price-${index}`}
                      type="number"
                      min={1}
                      step={0.5}
                      value={product.priceCents / 100}
                      onChange={event => {
                        update(index, { priceCents: Math.round(Number(event.target.value) * 100) });
                      }}
                    />
                  </Field>
                </div>
                <Field label="Tagline" id={`tagline-${index}`}>
                  <Input
                    id={`tagline-${index}`}
                    value={product.tagline}
                    onChange={event => {
                      update(index, { tagline: event.target.value });
                    }}
                  />
                </Field>
                <Field label="Description" id={`description-${index}`}>
                  <Textarea
                    id={`description-${index}`}
                    rows={3}
                    value={product.description}
                    onChange={event => {
                      update(index, { description: event.target.value });
                    }}
                  />
                </Field>
                <p className="text-right text-sm text-muted-foreground">{formatPrice(product.priceCents, 'EUR')}</p>
              </li>
            ))}
          </ol>
          {publish.isError && (
            <p role="alert" className="text-sm text-destructive">
              {publish.error.message}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              onClick={() => {
                publish.mutate();
              }}
              disabled={publish.isPending}
            >
              {publish.isPending ? 'Publishing…' : 'Publish to the shop'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
