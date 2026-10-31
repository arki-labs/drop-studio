import { SpanStatusCode, trace } from '@opentelemetry/api';

import { and, desc, eq, like, or } from '@arki/db/orm';
import { isFailure, orThrow } from '@arki/failure';

import type { Database } from '../../db';
import type { NewProduct } from '../catalog/types';
import type { CollectionId } from './ids';
import type { CollectionModel, DraftProduct, GeneratedCollection } from './types';
import { productIdFactory } from '../catalog/ids';
import { Product } from '../catalog/schema';
import { CollectionAlreadyPublished, CollectionNotFound } from './failures';
import { collectionIdFactory } from './ids';
import { Collection } from './schema';

const tracer = trace.getTracer('@drop-studio/backend');

/** The user a collection belongs to, typed from the `owner_id` column. */
type OwnerId = CollectionModel['ownerId'];

/** Stock a freshly published product starts with; the merchant restocks later (Phase 2). */
const LAUNCH_STOCK = 20;

export type PublishedCollection = {
  readonly collectionId: CollectionId;
  readonly slugs: readonly string[];
};

const kebab = (name: string) =>
  name
    .normalize('NFKD')
    .replaceAll(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '') || 'product';

/** One slug per name, never one the shop already has, never two alike. */
export function uniqueSlugs(names: readonly string[], taken: ReadonlySet<string>): string[] {
  const used = new Set(taken);
  return names.map(name => {
    const base = kebab(name);
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    return slug;
  });
}

/**
 * Collections: drafts the studio generated, and publishing them to the catalog.
 *
 * Every read and write takes the owner and matches on it. Someone else's
 * collection answers exactly like a missing one (`CollectionNotFound`), so a
 * guessed id never reveals that the collection exists.
 */
export class StudioRepository {
  constructor(private readonly db: Database) {}

  async createDraft(input: {
    ownerId: OwnerId;
    brief: string;
    generated: GeneratedCollection;
    provider: string;
    model: string;
  }): Promise<CollectionModel> {
    // A fresh id that fails to generate is a bug, not a business outcome (as in the catalog seed).
    const id = orThrow(collectionIdFactory.create());
    const [row] = await this.db
      .insert(Collection)
      .values({
        id,
        ownerId: input.ownerId,
        brief: input.brief,
        title: input.generated.title,
        products: input.generated.products,
        provider: input.provider,
        model: input.model,
      })
      .returning();
    if (!row) throw new Error('insert returned no row');
    return row;
  }

  async find(id: CollectionId, ownerId: OwnerId): Promise<CollectionModel | CollectionNotFound> {
    const row = await this.db.query.Collection.findFirst({ where: { id, ownerId } });
    return row ?? CollectionNotFound({ collectionId: id });
  }

  /** The owner's latest collections, newest first, with only what the list shows. */
  async list(ownerId: OwnerId, limit = 10) {
    return this.db
      .select({ id: Collection.id, title: Collection.title, status: Collection.status })
      .from(Collection)
      .where(eq(Collection.ownerId, ownerId))
      .orderBy(desc(Collection.createdAt))
      .limit(limit);
  }

  // #region publish
  /**
   * Put the approved products on the shelf: one transaction inserts them into
   * the catalog and marks the collection published, so a crash never leaves
   * half a collection in the shop. Its own span in the X-ray.
   */
  publish(
    id: CollectionId,
    ownerId: OwnerId,
    products: readonly DraftProduct[],
  ): Promise<PublishedCollection | CollectionNotFound | CollectionAlreadyPublished> {
    return tracer.startActiveSpan(
      'studio.publish',
      { attributes: { 'studio.products': products.length } },
      async span => {
        const result = await this.db.transaction(async tx => {
          const collection = await tx.query.Collection.findFirst({ where: { id, ownerId } });
          if (!collection) return CollectionNotFound({ collectionId: id });
          if (collection.status === 'published') return CollectionAlreadyPublished({ collectionId: id });

          // `tidal-mug` may already have `tidal-mug-2`, so read every slug that starts with a candidate.
          const candidates = products.map(product => kebab(product.name));
          const existing = await tx
            .select({ slug: Product.slug })
            .from(Product)
            .where(or(...candidates.map(candidate => like(Product.slug, `${candidate}%`))));
          const slugs = uniqueSlugs(
            products.map(product => product.name),
            new Set(existing.map(row => row.slug)),
          );

          const rows: NewProduct[] = products.map((product, index) => ({
            ...product,
            id: orThrow(productIdFactory.create()),
            slug: slugs[index] ?? kebab(product.name),
            stock: LAUNCH_STOCK,
          }));
          await tx.insert(Product).values(rows);
          await tx
            .update(Collection)
            .set({ status: 'published', products: [...products], publishedAt: new Date() })
            .where(and(eq(Collection.id, id), eq(Collection.ownerId, ownerId)));
          return { collectionId: id, slugs };
        });
        if (isFailure(result)) span.setStatus({ code: SpanStatusCode.ERROR, message: result.message });
        span.end();
        return result;
      },
    );
  }
  // #endregion publish
}

export const createStudioRepository = (db: Database) => new StudioRepository(db);
