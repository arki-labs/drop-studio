import { defineFeature } from '@arki/dot/feature';

/**
 * The merchant's studio: a brand brief becomes a draft collection (through
 * `@arki/ai`), the merchant edits it, and publishing puts it in the catalog.
 * No boot work: there is no studio seed. Its oRPC router is mounted in `api.ts`.
 */
export const studio = defineFeature('studio').entrypoints();
