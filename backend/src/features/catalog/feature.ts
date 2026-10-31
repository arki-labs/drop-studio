import { infra } from '@arki/dot';
import { defineFeature, entrypointOnly } from '@arki/dot/feature';

import { database } from '../../db';
import { ProductRepository } from './repository';
import { seedCatalog } from './seed';

/**
 * Seeds the launch catalog. An infra unit of the catalog feature, so it boots
 * after the `db` and `db-migrations` units and has its own span in the X-ray
 * boot waterfall.
 */
const catalogSeed = infra({
  name: 'catalog-seed',
  needs: { db: database.provides.db },
  boot: async ({ db }) => {
    await seedCatalog(new ProductRepository(db));
  },
});

/**
 * The catalog feature: products that the storefront lists and (from Phase 3)
 * the studio generates from supplier documents. Its oRPC router is mounted in
 * `api.ts`.
 */
export const catalog = defineFeature('catalog')
  .needs({ db: entrypointOnly(database.provides.db) })
  .infra(catalogSeed)
  .entrypoints();
