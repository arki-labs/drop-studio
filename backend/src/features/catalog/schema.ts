import { idColumns } from '@arki/db/id';
import { index, integer, jsonb, text, timestamp, varchar } from '@arki/db/pg';

import type { ProductAttributes } from './types';
import { schema } from '../_schema';
import { productIdKind } from './ids';
import { PRODUCT_CATEGORIES } from './types';

export const productCategoryEnum = schema.enum('product_category', PRODUCT_CATEGORIES);

export const Product = schema.table(
  'products',
  {
    id: idColumns(productIdKind).primaryColumn(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    tagline: text('tagline').notNull(),
    description: text('description').notNull(),
    category: productCategoryEnum('category').notNull(),
    priceCents: integer('price_cents').notNull(),
    currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
    material: text('material').notNull(),
    colorway: text('colorway').notNull(),
    stock: integer('stock').notNull().default(0),
    imageUrl: text('image_url'),
    attributes: jsonb('attributes').$type<ProductAttributes>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  table => [index('products_category_idx').on(table.category)],
);
