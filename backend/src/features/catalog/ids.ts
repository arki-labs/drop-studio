import type { IdOf } from '@arki/contracts';
import { createIdFactory } from '@arki/db/id';

/** `prd…` ids: typed column, zod schema and generator in one place. */
export const productIdFactory = createIdFactory('prd');

/** Product id, read off the factory's schema. */
export type ProductId = IdOf<typeof productIdFactory>;
