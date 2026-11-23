import type { IdOf } from '@arki/contracts';
import { defineId } from '@arki/contracts';

/** `prd…` ids: the declaration carries the zod schema and the generator. */
export const productIdKind = defineId('prd');

/** Product id, read off the declaration. */
export type ProductId = IdOf<typeof productIdKind>;
