import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { getBootedApp, handleAuthRequest } from '../api';
import { signUpRequest } from './test-requests';
import { SIGN_UP_BUDGET } from './unit';

/**
 * Sign-up with no proxy header configured (`CLIENT_IP_HEADER` unset, as in a
 * local run). Every account gets a model budget, so a caller who could forge
 * a new address per request could mint accounts without end.
 */
describe('sign-up limit without a proxy header', () => {
  beforeAll(async () => {
    await getBootedApp();
  });

  afterAll(async () => {
    await (await getBootedApp()).dispose();
  });

  it('gives a forged x-forwarded-for no fresh budget: every caller shares one', async () => {
    for (let account = 0; account < SIGN_UP_BUDGET.limit; account++) {
      const forged = { 'x-forwarded-for': `198.51.100.${String(account + 1)}` };
      const response = await handleAuthRequest(signUpRequest(`forger-${String(account)}@drop-studio.test`, forged));
      expect(response.status).toBe(200);
    }
    const refused = await handleAuthRequest(
      signUpRequest('forger-extra@drop-studio.test', { 'x-forwarded-for': '198.51.100.250' }),
    );
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toMatch(/^\d+$/);
  });
});
