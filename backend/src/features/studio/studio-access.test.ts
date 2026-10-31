import { createRouterClient } from '@orpc/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { actingAs } from '@arki/auth/testing';
import { orThrow } from '@arki/failure';

import type { FakeOllama } from '../../ai/fake-ollama';
import { AI_CALL_BUDGETS } from '../../ai/call-limit';
import { startFakeOllama } from '../../ai/fake-ollama';
import { appRouter, createRpcContext, getBootedApp } from '../../api';
import { SIGN_UP_BUDGET } from '../../auth/unit';
import { env } from '../../env';
import { collectionIdFactory } from './ids';

/** Matches `OLLAMA_BASE_URL` in vitest.config.ts. */
const FAKE_PORT = 3479;

const BRIEF = 'Fathom Goods makes calm, useful things for a kitchen that faces the sea. Autumn launch.';

const clientWith = async (headers: Headers) =>
  createRouterClient(appRouter, { context: await createRpcContext({ headers, visitorId: 'v_test' }) });

/** A real session for `email`, made through the real auth. */
async function signedIn(email: string) {
  const { headers } = await actingAs((await getBootedApp()).services.auth, { email });
  return clientWith(headers);
}

/** What a browser sends to `/api/auth/*`: the auth checks the origin on every POST. */
const authRequest = (path: string, init: { headers?: Headers; body?: unknown } = {}) => {
  const headers = new Headers(init.headers);
  headers.set('origin', env.APP_URL);
  headers.set('content-type', 'application/json');
  return new Request(new URL(`/api/auth${path}`, env.APP_URL), {
    method: 'POST',
    headers,
    body: JSON.stringify(init.body ?? {}),
  });
};

/** The `Cookie` header a browser would send back after this response. */
const cookiesFrom = (response: Response) =>
  new Headers({
    cookie: response.headers
      .getSetCookie()
      .map(cookie => cookie.split(';')[0])
      .join('; '),
  });

/**
 * Who may use the studio. It drafts with a paid model and publishes to the
 * public shop, so a guest must never reach it, a merchant must never see or
 * publish another merchant's collection, and one account must not be able to
 * run up the model bill. Real app, real auth, real (in-memory) database; only
 * the model is fake, at its HTTP boundary.
 */
describe('studio access', () => {
  let ollama: FakeOllama | undefined;

  beforeAll(async () => {
    await getBootedApp();
    ollama = await startFakeOllama({ port: FAKE_PORT });
  });

  afterAll(async () => {
    await ollama?.close();
    await (await getBootedApp()).dispose();
  });

  it('refuses a guest on every studio procedure, while the shop stays open', async () => {
    const guest = await clientWith(new Headers());
    const collectionId = orThrow(collectionIdFactory.create());
    const refused = { code: 'auth.unauthenticated', status: 401 };

    await expect(guest.studio.provider()).rejects.toMatchObject(refused);
    await expect(guest.studio.suggest({ brief: BRIEF })).rejects.toMatchObject(refused);
    await expect(guest.studio.generate({ brief: BRIEF })).rejects.toMatchObject(refused);
    await expect(guest.studio.collection({ collectionId })).rejects.toMatchObject(refused);
    await expect(guest.studio.collections()).rejects.toMatchObject(refused);
    await expect(
      guest.studio.publish({
        collectionId,
        products: [
          {
            name: 'Tide Mug',
            tagline: 'A mug for slow mornings',
            description: 'Stoneware, glazed the colour of a winter sea.',
            category: 'ceramics',
            priceCents: 3200,
            material: 'stoneware',
            colorway: 'sea green',
          },
        ],
      }),
    ).rejects.toMatchObject(refused);

    expect((await guest.catalog.list({})).length).toBeGreaterThan(0);
  });

  it('accepts the session a merchant gets by signing up, and refuses it after sign-out', async () => {
    const { auth } = (await getBootedApp()).services;
    const signUp = await auth.handler(
      authRequest('/sign-up/email', {
        body: { name: 'Ada', email: 'ada@drop-studio.test', password: 'a long enough password' },
      }),
    );
    expect(signUp.status).toBe(200);
    const session = cookiesFrom(signUp);

    expect(await (await clientWith(session)).studio.collections()).toEqual([]);

    const signOut = await auth.handler(authRequest('/sign-out', { headers: session }));
    expect(signOut.status).toBe(200);
    await expect((await clientWith(session)).studio.collections()).rejects.toMatchObject({
      code: 'auth.unauthenticated',
    });
  });

  it("answers another merchant's collection exactly like a missing one, and never publishes it", async () => {
    const alice = await signedIn('alice@drop-studio.test');
    const bob = await signedIn('bob@drop-studio.test');
    const { collectionId } = await alice.studio.generate({ brief: BRIEF });
    const draft = await alice.studio.collection({ collectionId });

    const missing = orThrow(collectionIdFactory.create());
    const notFound = (id: string) => ({ code: 'studio.collection_not_found', status: 404, data: { collectionId: id } });
    await expect(bob.studio.collection({ collectionId: missing })).rejects.toMatchObject(notFound(missing));
    await expect(bob.studio.collection({ collectionId })).rejects.toMatchObject(notFound(collectionId));
    await expect(bob.studio.publish({ collectionId, products: draft.products })).rejects.toMatchObject(
      notFound(collectionId),
    );
    expect(await bob.studio.collections()).toEqual([]);

    // Bob's attempt changed nothing: Alice's draft is still hers to publish.
    expect(await alice.studio.collection({ collectionId })).toMatchObject({ status: 'draft' });
    expect(await alice.studio.collections()).toEqual([{ id: collectionId, title: draft.title, status: 'draft' }]);
    await expect(alice.studio.publish({ collectionId, products: draft.products })).resolves.toMatchObject({
      collectionId,
    });
  });

  it('refuses model calls past the budget, for that account only', async () => {
    const carol = await signedIn('carol@drop-studio.test');
    const { limit } = AI_CALL_BUDGETS.suggest.perAccount;
    for (let call = 0; call < limit; call++) {
      expect((await carol.studio.suggest({ brief: BRIEF })).suggestions.length).toBeGreaterThan(0);
    }
    await expect(carol.studio.suggest({ brief: BRIEF })).rejects.toMatchObject({
      code: 'ai.call_limit_reached',
      status: 429,
      data: { action: 'suggest', limit },
    });

    const dave = await signedIn('dave@drop-studio.test');
    expect((await dave.studio.suggest({ brief: BRIEF })).suggestions.length).toBeGreaterThan(0);
  });

  it('refuses sign-ups past the budget for one client address, so one person cannot mint accounts', async () => {
    const { auth } = (await getBootedApp()).services;
    const signUpFrom = (address: string, email: string) =>
      auth.handler(
        authRequest('/sign-up/email', {
          headers: new Headers({ 'x-forwarded-for': address }),
          body: { name: 'Minter', email, password: 'a long enough password' },
        }),
      );

    for (let account = 0; account < SIGN_UP_BUDGET.limit; account++) {
      expect((await signUpFrom('203.0.113.7', `minter-${String(account)}@drop-studio.test`)).status).toBe(200);
    }
    const refused = await signUpFrom('203.0.113.7', 'minter-extra@drop-studio.test');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toMatch(/^\d+$/);

    expect((await signUpFrom('203.0.113.8', 'neighbour@drop-studio.test')).status).toBe(200);
  });
});
