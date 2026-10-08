import { createRouterClient } from '@orpc/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { appRouter, createRpcContext, getBootedApp } from '../../api';
import { ProductRepository } from './repository';
import { FATHOM_PRODUCTS, seedCatalog } from './seed';

/**
 * Boots the real DOT app on an in-memory PGlite (NODE_ENV=test), runs the
 * migrations, seeds, and calls procedures through the router. This is the
 * same path a request takes; nothing is mocked.
 */
describe('catalog', () => {
  const client = (async () =>
    createRouterClient(appRouter, {
      context: await createRpcContext({ headers: new Headers(), visitorId: 'v_test' }),
    }))();

  beforeAll(async () => {
    await getBootedApp();
  });

  afterAll(async () => {
    await (await getBootedApp()).dispose();
  });

  it('seeds the launch catalog exactly once, even if boot seeds again', async () => {
    const booted = await getBootedApp();
    // Boot already seeded; a second run (restart with a persisted database) must add nothing.
    const added = await seedCatalog(new ProductRepository(booted.services.db));
    expect(added).toBe(0);
    const api = await client;
    expect(await api.catalog.list({ limit: 60 })).toHaveLength(FATHOM_PRODUCTS.length);
  });

  it('filters by category so the storefront can show one shelf at a time', async () => {
    const api = await client;
    const ceramics = await api.catalog.list({ category: 'ceramics' });
    expect(ceramics.length).toBeGreaterThan(0);
    expect(ceramics.every(product => product.category === 'ceramics')).toBe(true);
  });

  it('searches name and tagline, case-insensitively', async () => {
    const api = await client;
    const hits = await api.catalog.list({ q: 'ENAMEL' });
    expect(hits.map(product => product.slug)).toEqual(
      expect.arrayContaining(['galley-enamel-plate', 'galley-enamel-mug']),
    );
  });

  it('resolves a product page by slug and 404s on an unknown one', async () => {
    const api = await client;
    const mug = await api.catalog.bySlug({ slug: 'tidal-mug' });
    expect(mug.id).toMatch(/^prd/);
    expect(mug.priceCents).toBe(3200);
    await expect(api.catalog.bySlug({ slug: 'does-not-exist' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejects a slug that is not kebab-case before touching the database', async () => {
    const api = await client;
    await expect(api.catalog.bySlug({ slug: 'Not A Slug' })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});
