import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { getBootedApp, handleAuthRequest } from '../api';
import { signUpRequest } from './test-requests';
import { SIGN_UP_BUDGET } from './unit';

// Before any import reads the env: this file runs behind a proxy that writes `x-real-ip`.
vi.hoisted(() => {
  process.env.CLIENT_IP_HEADER = 'x-real-ip';
});

/**
 * Sign-up behind a proxy (`CLIENT_IP_HEADER=x-real-ip`). The limit counts per
 * real client address, so one person cannot mint accounts, and their
 * neighbours keep their own budget.
 */
describe('sign-up limit behind a proxy', () => {
  beforeAll(async () => {
    await getBootedApp();
  });

  afterAll(async () => {
    await (await getBootedApp()).dispose();
  });

  it('refuses one address past the budget and still serves the next address', async () => {
    const from = (address: string) => ({ 'x-real-ip': address, 'x-forwarded-for': '198.51.100.9' });
    for (let account = 0; account < SIGN_UP_BUDGET.limit; account++) {
      const response = await handleAuthRequest(
        signUpRequest(`minter-${String(account)}@drop-studio.test`, from('203.0.113.7')),
      );
      expect(response.status).toBe(200);
    }
    expect((await handleAuthRequest(signUpRequest('minter-extra@drop-studio.test', from('203.0.113.7')))).status).toBe(
      429,
    );
    expect((await handleAuthRequest(signUpRequest('neighbour@drop-studio.test', from('203.0.113.8')))).status).toBe(
      200,
    );
  });
});
