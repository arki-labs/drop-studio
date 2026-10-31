import { createRouterClient } from '@orpc/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { actingAs } from '@arki/auth/testing';

import type { FakeOllama } from '../../ai/fake-ollama';
import { AI_CALL_BUDGETS } from '../../ai/call-limit';
import { startFakeOllama } from '../../ai/fake-ollama';
import { appRouter, createRpcContext, getBootedApp } from '../../api';

/** Matches `OLLAMA_BASE_URL` in vitest.config.ts. */
const FAKE_PORT = 3479;

const BRIEF = 'Fathom Goods makes calm, useful things for a kitchen that faces the sea. Autumn launch.';

async function signedIn(email: string) {
  const { headers } = await actingAs((await getBootedApp()).services.auth, { email });
  return createRouterClient(appRouter, { context: await createRpcContext({ headers, visitorId: 'v_test' }) });
}

/**
 * The studio-wide model budget. Sign-up is open, so the per-account budget
 * alone would let one person with many accounts run up the bill. Its own file:
 * the limiter counts per process, and this test spends the whole budget.
 */
describe('studio-wide model budget', () => {
  let ollama: FakeOllama | undefined;

  beforeAll(async () => {
    await getBootedApp();
    ollama = await startFakeOllama({ port: FAKE_PORT });
  });

  afterAll(async () => {
    await ollama?.close();
    await (await getBootedApp()).dispose();
  });

  it('tells the next merchant the studio is busy once the others spent the budget', async () => {
    const { perAccount, global } = AI_CALL_BUDGETS.suggest;
    let spent = 0;
    for (let account = 0; spent < global.limit; account++) {
      const merchant = await signedIn(`heavy-${String(account)}@drop-studio.test`);
      const calls = Math.min(perAccount.limit, global.limit - spent);
      for (let call = 0; call < calls; call++) await merchant.studio.suggest({ brief: BRIEF });
      spent += calls;
    }

    const late = await signedIn('late@drop-studio.test');
    await expect(late.studio.suggest({ brief: BRIEF })).rejects.toMatchObject({
      code: 'ai.studio_busy',
      status: 503,
      data: { action: 'suggest' },
    });
    // Only the spent action is busy: drafting has its own studio-wide budget.
    await expect(late.studio.generate({ brief: BRIEF })).resolves.toHaveProperty('collectionId');
  });
});
