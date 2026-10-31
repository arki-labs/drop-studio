import type { AiCallAction } from './failures';
import { AiCallLimitReached } from './failures';

/** How many calls one account may make per window. */
export type CallBudget = { readonly limit: number; readonly windowSeconds: number };

/** The studio's budgets: drafting a collection costs more than a few suggestions. */
export const AI_CALL_BUDGETS: Readonly<Record<AiCallAction, CallBudget>> = {
  generate: { limit: 10, windowSeconds: 60 * 60 },
  suggest: { limit: 30, windowSeconds: 60 * 60 },
};

/** Above this many tracked windows, expired ones are dropped before a new one is added. */
const SWEEP_AT = 1000;

/**
 * The cost guard on model calls: a fixed-window counter per account and action.
 *
 * IN MEMORY, PER PROCESS. The counts live in this Map: a restart clears them,
 * and two replicas would each allow the full budget. That is right for this
 * demo, which runs as one process (PGlite allows one per data folder). A
 * deploy with more than one process needs a shared store, such as Redis
 * through `@arki/kv`.
 *
 * `now` is there for tests that move time; the app uses the wall clock.
 */
export function createAiCallLimiter(
  budgets: Readonly<Record<AiCallAction, CallBudget>> = AI_CALL_BUDGETS,
  now: () => number = Date.now,
) {
  const windows = new Map<string, { count: number; resetsAt: number }>();

  const sweep = (at: number) => {
    if (windows.size < SWEEP_AT) return;
    for (const [key, window] of windows) if (window.resetsAt <= at) windows.delete(key);
  };

  return {
    /** Count one call. Past the budget it returns `AiCallLimitReached` and counts nothing. */
    take(action: AiCallAction, accountId: string): { readonly remaining: number } | AiCallLimitReached {
      const { limit, windowSeconds } = budgets[action];
      const at = now();
      const key = `${action}:${accountId}`;
      const window = windows.get(key);
      if (window === undefined || window.resetsAt <= at) {
        sweep(at);
        windows.set(key, { count: 1, resetsAt: at + windowSeconds * 1000 });
        return { remaining: limit - 1 };
      }
      if (window.count >= limit) {
        return AiCallLimitReached({ action, limit, retryAfterSeconds: Math.ceil((window.resetsAt - at) / 1000) });
      }
      window.count += 1;
      return { remaining: limit - window.count };
    },
  };
}

/** The one limiter the studio router uses. */
export const aiCallLimiter = createAiCallLimiter();
