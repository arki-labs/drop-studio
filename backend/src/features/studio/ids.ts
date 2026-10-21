import type { IdOf } from '@arki/contracts';
import { createIdFactory } from '@arki/db/id';

/** `col…` ids: one generated collection, draft or published. */
export const collectionIdFactory = createIdFactory('col');

export type CollectionId = IdOf<typeof collectionIdFactory>;
