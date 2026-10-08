import { service } from '@arki/dot/plugin';
import { defineFeature } from '@arki/feature';

import type { Database } from '../../db';
import { catalogRouter } from './api';
import { createProductRepository, ProductRepository } from './repository';
import { seedCatalog } from './seed';

/**
 * The catalog feature: products that the storefront lists and (from Phase 3)
 * the studio generates from supplier documents.
 *
 * `boot` runs inside the DOT lifecycle after the `db` and `migrations` plugins,
 * so seeding is a plugin hook with its own span in the X-ray boot waterfall.
 */
export const catalog = defineFeature('catalog', {
  router: { catalog: catalogRouter },
  repos: { catalog: createProductRepository },
  needs: { db: service<Database>() },
  boot: async ({ db }) => {
    await seedCatalog(new ProductRepository(db));
  },
});
