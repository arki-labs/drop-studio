import { Link } from '@tanstack/react-router';

import { cn } from '@arki/ui/cn';

import { formatPrice, titleCase } from '~/lib/format';

/** The fields the storefront needs; procedures return a superset. */
export type ProductSummary = {
  slug: string;
  name: string;
  tagline: string;
  category: 'ceramics' | 'textiles' | 'enamelware' | 'leather' | 'paper';
  priceCents: number;
  currency: string;
  imageUrl: string | null;
};

/**
 * Until Phase 4 renders real campaign imagery, each product gets a tile in its
 * category's palette with its initial. Deterministic, so SSR and client agree.
 */
const CATEGORY_TILES: Record<ProductSummary['category'], string> = {
  ceramics: 'from-stone-200 to-emerald-100 text-emerald-900',
  textiles: 'from-indigo-100 to-slate-200 text-indigo-950',
  enamelware: 'from-sky-100 to-white text-sky-900',
  leather: 'from-amber-100 to-orange-50 text-amber-950',
  paper: 'from-rose-50 to-stone-100 text-rose-900',
};

export function ProductTile({ product, className }: { product: ProductSummary; className?: string }) {
  if (product.imageUrl) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        className={cn('aspect-square w-full rounded-xl object-cover', className)}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={cn(
        'flex aspect-square w-full items-end rounded-xl bg-gradient-to-br p-5 font-serif text-7xl',
        CATEGORY_TILES[product.category],
        className,
      )}
    >
      {product.name.charAt(0)}
    </div>
  );
}

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <Link
      to="/shop/$slug"
      params={{ slug: product.slug }}
      className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <ProductTile product={product} className="transition-transform group-hover:scale-[1.01]" />
      <div className="flex flex-col gap-1 px-1 pb-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-xl tracking-tight">{product.name}</h3>
          <p className="shrink-0 text-sm">{formatPrice(product.priceCents, product.currency)}</p>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.tagline}</p>
        <p className="pt-1 text-xs tracking-wide text-muted-foreground uppercase">{titleCase(product.category)}</p>
      </div>
    </Link>
  );
}
