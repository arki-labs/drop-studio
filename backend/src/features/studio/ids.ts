import type { IdOf } from '@arki/contracts';
import { defineId } from '@arki/contracts';

/** `col…` ids: one generated collection, draft or published. */
export const collectionIdKind = defineId('col');

export type CollectionId = IdOf<typeof collectionIdKind>;
