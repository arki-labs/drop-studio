import { describe, expect, it } from 'vitest';

import { SIGN_UP_BUDGET } from '../auth/unit';
import { AI_CALL_BUDGETS, createAiCallLimiter } from './call-limit';

const budget = (limit: number) => ({ limit, windowSeconds: 60 });

/**
 * The cost guard's arithmetic, with a clock the test moves. The router tests
 * (`studio-access.test.ts`, `studio-busy.test.ts`) prove it is wired in front
 * of the model.
 */
describe('ai call limiter', () => {
  it('keeps one address below the studio-wide cap: its accounts times their budget never reach it', () => {
    for (const { perAccount, global } of Object.values(AI_CALL_BUDGETS)) {
      expect(perAccount.windowSeconds).toBe(SIGN_UP_BUDGET.windowSeconds);
      expect(global.windowSeconds).toBe(SIGN_UP_BUDGET.windowSeconds);
      expect(SIGN_UP_BUDGET.limit * perAccount.limit).toBeLessThan(global.limit);
    }
  });

  it('lets a merchant back in once the window has passed, so a refusal is never permanent', () => {
    let now = 0;
    const limiter = createAiCallLimiter(
      {
        generate: { perAccount: budget(2), global: budget(100) },
        suggest: { perAccount: budget(5), global: budget(100) },
      },
      () => now,
    );
    expect(limiter.take('generate', 'usr_a')).toEqual({ remaining: 1 });
    expect(limiter.take('generate', 'usr_a')).toEqual({ remaining: 0 });

    now = 15_000;
    expect(limiter.take('generate', 'usr_a')).toMatchObject({
      code: 'ai.call_limit_reached',
      data: { action: 'generate', limit: 2, retryAfterSeconds: 45 },
    });

    now = 60_000;
    expect(limiter.take('generate', 'usr_a')).toEqual({ remaining: 1 });
  });

  it('keeps one budget per account and per action, so one heavy user never blocks another', () => {
    const limiter = createAiCallLimiter(
      {
        generate: { perAccount: budget(2), global: budget(100) },
        suggest: { perAccount: budget(5), global: budget(100) },
      },
      () => 0,
    );
    limiter.take('generate', 'usr_a');
    limiter.take('generate', 'usr_a');
    expect(limiter.take('generate', 'usr_a')).toMatchObject({ code: 'ai.call_limit_reached' });
    expect(limiter.take('generate', 'usr_b')).toEqual({ remaining: 1 });
    expect(limiter.take('suggest', 'usr_a')).toEqual({ remaining: 4 });
  });

  it('refuses everyone once the studio-wide cap is spent, so many accounts cannot multiply the bill', () => {
    let now = 0;
    const limiter = createAiCallLimiter(
      {
        generate: { perAccount: budget(10), global: budget(3) },
        suggest: { perAccount: budget(10), global: budget(100) },
      },
      () => now,
    );
    for (let call = 0; call < 3; call++) expect(limiter.take('generate', 'usr_a')).not.toHaveProperty('code');

    now = 20_000;
    expect(limiter.take('generate', 'usr_b')).toMatchObject({
      code: 'ai.studio_busy',
      data: { action: 'generate', retryAfterSeconds: 40 },
    });
    expect(limiter.take('suggest', 'usr_b')).toEqual({ remaining: 9 });

    // A refused call spent nothing: B starts the next window with a full budget.
    now = 60_000;
    expect(limiter.take('generate', 'usr_b')).toEqual({ remaining: 9 });
  });
});
