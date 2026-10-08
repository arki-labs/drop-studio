import { ORPCError } from '@orpc/server';

import { publicProcedure } from '../../../core/orpc';
import { listProductsInput, PRODUCT_CATEGORIES, productSlugInput } from '../types';

export const catalogRouter = {
  /** Storefront grid. Filters are optional; the default page is the whole drop. */
  list: publicProcedure.input(listProductsInput).handler(({ context, input }) => context.repo.catalog.list(input)),

  /** Product page. */
  bySlug: publicProcedure.input(productSlugInput).handler(async ({ context, input }) => {
    const product = await context.repo.catalog.findBySlug(input.slug);
    if (!product) {
      throw new ORPCError('NOT_FOUND', { message: `No product with slug "${input.slug}"` });
    }
    return product;
  }),

  /** Static for now; Phase 3 derives categories from extracted products. */
  categories: publicProcedure.handler(() => PRODUCT_CATEGORIES),
};
