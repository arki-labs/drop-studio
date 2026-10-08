import { createIdFactory } from '@arki/db/id-factory';

import type { ProductId } from './types';

/** `prd_…` ids: typed column, zod schema and generator in one place. */
export const productIdFactory = createIdFactory<'prd', ProductId>('prd');
