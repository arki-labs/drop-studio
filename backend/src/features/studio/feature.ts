import { feature } from '@arki/dot/feature';

import { studioRouter } from './api';
import { createStudioRepository } from './repository';

/**
 * The merchant's studio: a brand brief becomes a draft collection (through
 * `@arki/ai`), the merchant edits it, and publishing puts it in the catalog.
 * No boot work: there is no studio seed.
 */
export const studio = feature('studio', {
  router: { studio: studioRouter },
  repos: { studio: createStudioRepository },
});
