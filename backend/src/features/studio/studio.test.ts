import { createRouterClient } from '@orpc/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { actingAs } from '@arki/auth/testing';

import type { FakeOllama } from '../../ai/fake-ollama';
import { INVALID_MARKER, startFakeOllama } from '../../ai/fake-ollama';
import { appRouter, createRpcContext, getBootedApp } from '../../api';
import { uniqueSlugs } from './repository';

/** Matches `OLLAMA_BASE_URL` in vitest.config.ts. */
const FAKE_PORT = 3479;

const BRIEF = 'Fathom Goods makes calm, useful things for a kitchen that faces the sea. Autumn launch.';

/**
 * Journey J1 through the real router, the real `@arki/ai` provider and a real
 * (in-memory) database. Only the model is fake, at its HTTP boundary.
 */
describe('studio: brief to storefront', () => {
  // The studio needs a signed-in merchant: a real session through the real auth.
  // One merchant per test, so no test spends another's model budget.
  const merchant = async (email: string) => {
    const { headers } = await actingAs((await getBootedApp()).services.auth, { email });
    return createRouterClient(appRouter, { context: await createRpcContext({ headers, visitorId: 'v_test' }) });
  };
  let ollama: FakeOllama | undefined;

  beforeAll(async () => {
    await getBootedApp();
  });

  afterAll(async () => {
    await ollama?.close();
    await (await getBootedApp()).dispose();
  });

  it('says so when no provider answers, and invents nothing', async () => {
    const api = await merchant('merchant-1@drop-studio.test');
    expect(await api.studio.provider()).toMatchObject({ ready: false, provider: 'ollama', problem: 'unreachable' });
    await expect(api.studio.generate({ brief: BRIEF })).rejects.toMatchObject({ code: 'ai.provider_missing' });
    expect(await api.studio.collections()).toEqual([]);
  });

  it('returns a failure when the model answers in the wrong shape, and stores no draft', async () => {
    ollama = await startFakeOllama({ port: FAKE_PORT });
    const api = await merchant('merchant-2@drop-studio.test');
    expect(await api.studio.provider()).toMatchObject({ ready: true });
    await expect(api.studio.generate({ brief: `${BRIEF} ${INVALID_MARKER}` })).rejects.toMatchObject({
      code: 'ai.generation_failed',
    });
    expect(await api.studio.collections()).toEqual([]);
  });

  it('drafts a collection, publishes the edited version once, and the shop lists it', async () => {
    const api = await merchant('merchant-3@drop-studio.test');
    const { collectionId } = await api.studio.generate({ brief: BRIEF });
    const draft = await api.studio.collection({ collectionId });
    expect(draft.status).toBe('draft');
    expect(draft.products.length).toBeGreaterThanOrEqual(3);

    const edited = draft.products.map((product, index) =>
      index === 0 ? { ...product, name: 'Harbour Beacon Mug', priceCents: 3600 } : product,
    );
    const published = await api.studio.publish({ collectionId, products: edited });
    expect(published.slugs[0]).toBe('harbour-beacon-mug');

    const [mug] = await api.catalog.list({ q: 'Harbour Beacon' });
    expect(mug).toMatchObject({ slug: 'harbour-beacon-mug', priceCents: 3600 });
    await expect(api.studio.publish({ collectionId, products: edited })).rejects.toMatchObject({
      code: 'studio.collection_already_published',
    });
  });

  it('publishing the same names again never reuses a slug', async () => {
    const api = await merchant('merchant-4@drop-studio.test');
    const slugsOf = async () => {
      const { collectionId } = await api.studio.generate({ brief: BRIEF });
      const draft = await api.studio.collection({ collectionId });
      return (await api.studio.publish({ collectionId, products: draft.products })).slugs;
    };
    // Three publishes of the same three names: nine products, nine different slugs,
    // even after `pilot-scarf-2` exists (a unique-key clash would be a 500).
    const all = [...(await slugsOf()), ...(await slugsOf()), ...(await slugsOf())];
    expect(new Set(all).size).toBe(9);
  });

  it('gives every product a slug the shop does not have yet', () => {
    expect(uniqueSlugs(['Tidal Mug', 'Tidal Mug', 'Café Bowl'], new Set(['tidal-mug']))).toEqual([
      'tidal-mug-2',
      'tidal-mug-3',
      'cafe-bowl',
    ]);
  });
});
