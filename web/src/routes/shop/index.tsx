import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';

import { cn } from '@arki/ui/cn';

import { ProductCard } from '~/components/product-card';
import { site } from '~/config';
import { titleCase } from '~/lib/format';
import { orpc } from '~/lib/orpc/client';

const searchSchema = z.object({
  category: z.enum(['ceramics', 'textiles', 'enamelware', 'leather', 'paper']).optional(),
});

const listInput = (category: z.infer<typeof searchSchema>['category']) => ({
  ...(category ? { category } : {}),
  limit: 60,
});

export const Route = createFileRoute('/shop/')({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ category: search.category }),
  loader: async ({ context, deps }) => {
    // `staleTime: 'static'` = serve what is cached, fetch only when missing (the
    // loader's job); components below still revalidate on their own schedule.
    await Promise.all([
      context.queryClient.query({
        ...orpc.catalog.list.queryOptions({ input: listInput(deps.category) }),
        staleTime: 'static',
      }),
      context.queryClient.query({ ...orpc.catalog.categories.queryOptions(), staleTime: 'static' }),
    ]);
  },
  head: () => ({ meta: [{ title: `Shop · ${site.brand}` }] }),
  component: ShopPage,
});

function ShopPage() {
  const { category } = Route.useSearch();
  const products = useSuspenseQuery(orpc.catalog.list.queryOptions({ input: listInput(category) }));
  const categories = useSuspenseQuery(orpc.catalog.categories.queryOptions());

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium tracking-wide text-primary uppercase">{site.brand}</p>
        <h1 className="font-serif text-4xl tracking-tight lg:text-5xl">The autumn drop</h1>
        <p className="max-w-xl text-muted-foreground">
          Twelve objects for a kitchen that faces the sea. Each page you open here is one traced request.
        </p>
      </header>

      <nav aria-label="Categories" className="flex flex-wrap gap-2">
        <FilterChip to="/shop" active={category === undefined}>
          All
        </FilterChip>
        {categories.data.map(value => (
          <FilterChip key={value} to="/shop" search={{ category: value }} active={category === value}>
            {titleCase(value)}
          </FilterChip>
        ))}
      </nav>

      {products.data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
          Nothing in this shelf yet.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {products.data.map(product => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type FilterChipProps = {
  to: '/shop';
  search?: z.infer<typeof searchSchema>;
  active: boolean;
  children: React.ReactNode;
};

function FilterChip({ to, search, active, children }: FilterChipProps) {
  return (
    <Link
      to={to}
      search={search ?? {}}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'rounded-full border px-4 py-1.5 text-sm transition-colors',
        active
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-card text-foreground hover:border-foreground/40',
      )}
    >
      {children}
    </Link>
  );
}
