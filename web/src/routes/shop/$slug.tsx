import { ORPCError } from '@orpc/client';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';

import { Badge } from '@arki/ui/badge';

import { ProductTile } from '~/components/product-card';
import { site } from '~/config';
import { formatPrice, titleCase } from '~/lib/format';
import { orpc } from '~/lib/orpc/client';

export const Route = createFileRoute('/shop/$slug')({
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.query({
        ...orpc.catalog.bySlug.queryOptions({ input: { slug: params.slug } }),
        staleTime: 'static',
      });
    } catch (error) {
      if (error instanceof ORPCError && error.code === 'NOT_FOUND') throw notFound();
      throw error;
    }
  },
  head: ({ params }) => ({ meta: [{ title: `${params.slug} · ${site.brand}` }] }),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: product } = useSuspenseQuery(orpc.catalog.bySlug.queryOptions({ input: { slug } }));

  const facts: [string, string | undefined][] = [
    ['Material', product.material],
    ['Colourway', product.colorway],
    ['Dimensions', product.attributes.dimensions],
    ['Weight', product.attributes.weightGrams ? `${product.attributes.weightGrams} g` : undefined],
    ['Care', product.attributes.care],
    ['Made in', product.attributes.madeIn],
    ['In stock', `${product.stock}`],
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12">
      <nav className="text-sm text-muted-foreground">
        <Link to="/shop" className="hover:text-foreground">
          Shop
        </Link>
        <span aria-hidden className="px-2">
          /
        </span>
        <Link to="/shop" search={{ category: product.category }} className="hover:text-foreground">
          {titleCase(product.category)}
        </Link>
      </nav>

      <article className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <ProductTile product={product} className="aspect-[4/5] rounded-2xl" />

        <div className="flex flex-col gap-8">
          <header className="flex flex-col gap-3">
            <Badge variant="secondary" className="w-fit">
              {titleCase(product.category)}
            </Badge>
            <h1 className="font-serif text-4xl tracking-tight lg:text-5xl">{product.name}</h1>
            <p className="text-lg text-muted-foreground">{product.tagline}</p>
            <p className="font-serif text-3xl">{formatPrice(product.priceCents, product.currency)}</p>
          </header>

          <p className="leading-relaxed">{product.description}</p>

          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 border-t border-border pt-6 text-sm">
            {facts
              .filter((fact): fact is [string, string] => fact[1] !== undefined)
              .map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      </article>
    </div>
  );
}
