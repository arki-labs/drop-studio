import { z } from '@arki/contracts';

import type { Collection } from './schema';
import { productCategorySchema } from '../catalog/types';
import { collectionIdFactory } from './ids';

export const COLLECTION_STATUSES = ['draft', 'published'] as const;

// #region collection-schema
/**
 * One product the model drafts and the merchant edits. It is both the shape
 * the model is asked for and the shape `publish` accepts, so a value the
 * merchant sends back is checked by the same rules as the model's answer.
 */
export const draftProductSchema = z.object({
  name: z.string().trim().min(2).max(60),
  tagline: z.string().trim().min(4).max(140),
  description: z.string().trim().min(10).max(600),
  category: productCategorySchema,
  /** Integer euro cents, like every price in the catalog. */
  priceCents: z.number().int().min(100).max(100_000),
  material: z.string().trim().min(2).max(80),
  colorway: z.string().trim().min(2).max(60),
});
export type DraftProduct = z.infer<typeof draftProductSchema>;

/** What the generation step must return. Anything else is a failure, not a draft. */
export const generatedCollectionSchema = z.object({
  title: z.string().trim().min(2).max(80),
  products: z.array(draftProductSchema).min(3).max(5),
});
export type GeneratedCollection = z.infer<typeof generatedCollectionSchema>;
// #endregion collection-schema

export const SUGGESTION_KINDS = ['tagline', 'product'] as const;

/** What the "suggest" step must return: two or three short ideas. */
export const suggestionsSchema = z.object({
  suggestions: z
    .array(z.object({ kind: z.enum(SUGGESTION_KINDS), text: z.string().trim().min(3).max(140) }))
    .min(2)
    .max(3),
});
export type Suggestions = z.infer<typeof suggestionsSchema>;

export const briefInput = z.object({
  brief: z.string().trim().min(20, 'Write at least a sentence about the brand.').max(2000),
});
export type BriefInput = z.infer<typeof briefInput>;

export const collectionIdInput = z.object({ collectionId: collectionIdFactory.schema });

export const publishInput = z.object({
  collectionId: collectionIdFactory.schema,
  products: z.array(draftProductSchema).min(1).max(5),
});
export type PublishInput = z.infer<typeof publishInput>;

export type CollectionModel = typeof Collection.$inferSelect;
export type NewCollection = typeof Collection.$inferInsert;
