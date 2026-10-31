import { describe, expect, it } from 'vitest';

import { createAiCallLimiter } from './call-limit';

/**
 * The cost guard's arithmetic, with a clock the test moves. The router test
 * (`studio-access.test.ts`) proves the guard is wired in front of the model.
 */
describe('ai call limiter', () => {
  const budgets = { generate: { limit: 2, windowSeconds: 60 }, suggest: { limit: 5, windowSeconds: 60 } };

  it('lets a merchant back in once the window has passed, so a refusal is never permanent', () => {
    let now = 0;
    const limiter = createAiCallLimiter(budgets, () => now);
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
    const limiter = createAiCallLimiter(budgets, () => 0);
    limiter.take('generate', 'usr_a');
    limiter.take('generate', 'usr_a');
    expect(limiter.take('generate', 'usr_a')).toMatchObject({ code: 'ai.call_limit_reached' });
    expect(limiter.take('generate', 'usr_b')).toEqual({ remaining: 1 });
    expect(limiter.take('suggest', 'usr_a')).toEqual({ remaining: 4 });
  });
});
