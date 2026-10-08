import { and, count, desc, eq, ilike, or } from '@arki/db/orm';

import type { Database } from '../../db';
import type { ListProductsInput, NewProduct, ProductModel } from './types';
import { Product } from './schema';

/** All catalog reads and writes. Procedures never touch tables directly. */
export class ProductRepository {
  constructor(private readonly db: Database) {}

  async list(input: ListProductsInput): Promise<ProductModel[]> {
    const filters = [
      input.category ? eq(Product.category, input.category) : undefined,
      input.q ? or(ilike(Product.name, `%${input.q}%`), ilike(Product.tagline, `%${input.q}%`)) : undefined,
    ];
    return this.db
      .select()
      .from(Product)
      .where(and(...filters))
      .orderBy(desc(Product.createdAt), Product.name)
      .limit(input.limit);
  }

  async findBySlug(slug: string): Promise<ProductModel | undefined> {
    return this.db.query.Product.findFirst({ where: { slug } });
  }

  async count(): Promise<number> {
    const [row] = await this.db.select({ value: count() }).from(Product);
    return row?.value ?? 0;
  }

  async insertMany(rows: readonly NewProduct[]): Promise<number> {
    if (rows.length === 0) return 0;
    const inserted = await this.db
      .insert(Product)
      .values([...rows])
      .returning({ id: Product.id });
    return inserted.length;
  }
}

export const createProductRepository = (db: Database) => new ProductRepository(db);
