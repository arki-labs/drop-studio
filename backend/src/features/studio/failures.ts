import { z } from '@arki/contracts';
import { defineFailure } from '@arki/failure';

export const CollectionNotFound = defineFailure('studio.collection_not_found', {
  status: 404,
  data: z.object({ collectionId: z.string() }),
  message: 'No collection {collectionId}',
});
export type CollectionNotFound = ReturnType<typeof CollectionNotFound>;

/** Publishing twice would list every product twice. */
export const CollectionAlreadyPublished = defineFailure('studio.collection_already_published', {
  status: 409,
  data: z.object({ collectionId: z.string() }),
  message: 'Collection {collectionId} is already on the shelf',
});
export type CollectionAlreadyPublished = ReturnType<typeof CollectionAlreadyPublished>;
