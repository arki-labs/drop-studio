import { z } from '@arki/contracts';

import type { Product } from './schema';

/** Branded product id. The `prd` prefix is enforced by `productIdFactory`. */
export type ProductId = `prd${string}` & { readonly __brand: 'ProductId' };

export const PRODUCT_CATEGORIES = ['ceramics', 'textiles', 'enamelware', 'leather', 'paper'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export const productCategorySchema = z.enum(PRODUCT_CATEGORIES);

/** Free-form, typed attributes a listing carries (Phase 3 extracts these from supplier PDFs). */
export const productAttributesSchema = z.object({
  dimensions: z.string().optional(),
  weightGrams: z.number().int().positive().optional(),
  care: z.string().optional(),
  madeIn: z.string().optional(),
});
export type ProductAttributes = z.infer<typeof productAttributesSchema>;

export type ProductModel = typeof Product.$inferSelect;
export type NewProduct = typeof Product.$inferInsert;

export const listProductsInput = z.object({
  category: productCategorySchema.optional(),
  q: z.string().trim().min(1).max(80).optional(),
  limit: z.number().int().min(1).max(60).default(24),
});
export type ListProductsInput = z.infer<typeof listProductsInput>;

export const productSlugInput = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be kebab-case'),
});
