import { idColumns } from '@arki/db/id';
import { index, jsonb, text, timestamp } from '@arki/db/pg';

import type { DraftProduct } from './types';
import { schema } from '../_schema';
import { userForeignKeys } from '../../auth/schema';
import { collectionIdKind } from './ids';
import { COLLECTION_STATUSES } from './types';

export const collectionStatusEnum = schema.enum('collection_status', COLLECTION_STATUSES);

/**
 * A collection the studio generated from a brief. While it is a draft its
 * products live here as JSON; publishing copies them into the catalog's
 * `products` table and marks the collection published.
 *
 * Each collection belongs to the merchant who generated it (`ownerId`); the
 * studio shows and publishes only the caller's own.
 */
export const Collection = schema.table(
  'collections',
  {
    id: idColumns(collectionIdKind).primaryColumn(),
    ownerId: userForeignKeys.required('owner_id', { onDelete: 'cascade' }),
    brief: text('brief').notNull(),
    title: text('title').notNull(),
    status: collectionStatusEnum('status').notNull().default('draft'),
    products: jsonb('products').$type<DraftProduct[]>().notNull(),
    /** Which provider and model drafted it, shown in the studio and the X-ray. */
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  table => [index('collections_owner_created_idx').on(table.ownerId, table.createdAt)],
);
