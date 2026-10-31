import type { AiCallAction } from './failures';
import { AiCallLimitReached, AiStudioBusy } from './failures';

/** How many calls fit in one window. */
export type CallBudget = { readonly limit: number; readonly windowSeconds: number };

/**
 * Two budgets per action. `perAccount` stops one merchant from running up the
 * bill. `global` caps every merchant together: sign-up is open, so one person
 * with many accounts would otherwise multiply the per-account budget.
 *
 * The global cap trades availability for a bounded model bill, on purpose.
 * Someone with enough fake accounts can spend it, and then every merchant sees
 * "the studio is busy" until the window ends: a denial of service, never a
 * bigger bill. A public deploy should turn on email verification (or gate
 * sign-up) so that is rarely worth trying. One client address can open
 * `SIGN_UP_BUDGET.limit` accounts per hour; times `perAccount` that stays
 * below `global`, so one address alone cannot spend the cap
 * (`call-limit.test.ts` checks it).
 */
export type ActionBudgets = { readonly perAccount: CallBudget; readonly global: CallBudget };

const HOUR = 60 * 60;

/** The studio's budgets: drafting a collection costs more than a few suggestions. */
export const AI_CALL_BUDGETS: Readonly<Record<AiCallAction, ActionBudgets>> = {
  generate: { perAccount: { limit: 5, windowSeconds: HOUR }, global: { limit: 30, windowSeconds: HOUR } },
  suggest: { perAccount: { limit: 15, windowSeconds: HOUR }, global: { limit: 100, windowSeconds: HOUR } },
};

/** Above this many tracked windows, expired ones are dropped before a new one is added. */
const SWEEP_AT = 1000;

/**
 * Fixed-window counters by key.
 *
 * IN MEMORY, PER PROCESS. The counts live in this Map: a restart clears them,
 * and two replicas would each allow the full budget. That is right for this
 * demo, which runs as one process (PGlite allows one per data folder). A
 * deploy with more than one process needs a shared store, such as Redis
 * through `@arki/kv`.
 */
function createWindowCounter(now: () => number) {
  const windows = new Map<string, { count: number; resetsAt: number }>();
  const open = (key: string, at: number) => {
    const window = windows.get(key);
    return window !== undefined && window.resetsAt > at ? window : undefined;
  };

  return {
    /** Seconds until `key` has room again under `budget`; 0 when it has room now. */
    waitSeconds(key: string, budget: CallBudget): number {
      const at = now();
      const window = open(key, at);
      return window !== undefined && window.count >= budget.limit ? Math.ceil((window.resetsAt - at) / 1000) : 0;
    },
    /** Count one use of `key`; returns how many are left in its window. */
    hit(key: string, budget: CallBudget): number {
      const at = now();
      const window = open(key, at);
      if (window !== undefined) {
        window.count += 1;
        return budget.limit - window.count;
      }
      if (windows.size >= SWEEP_AT) {
        for (const [stale, entry] of windows) if (entry.resetsAt <= at) windows.delete(stale);
      }
      windows.set(key, { count: 1, resetsAt: at + budget.windowSeconds * 1000 });
      return budget.limit - 1;
    },
  };
}

/**
 * The cost guard on model calls: the account's budget, then the studio-wide
 * one. A refused call counts against neither. In memory, per process (see
 * `createWindowCounter`). `now` is there for tests that move time.
 */
export function createAiCallLimiter(
  budgets: Readonly<Record<AiCallAction, ActionBudgets>> = AI_CALL_BUDGETS,
  now: () => number = Date.now,
) {
  const counter = createWindowCounter(now);

  return {
    /** Count one call, or refuse it: `AiCallLimitReached` for this account, `AiStudioBusy` for everyone. */
    take(action: AiCallAction, accountId: string): { readonly remaining: number } | AiCallLimitReached | AiStudioBusy {
      const { perAccount, global } = budgets[action];
      const accountKey = `${action}:account:${accountId}`;
      const globalKey = `${action}:all`;

      const accountWait = counter.waitSeconds(accountKey, perAccount);
      if (accountWait > 0)
        return AiCallLimitReached({ action, limit: perAccount.limit, retryAfterSeconds: accountWait });
      const globalWait = counter.waitSeconds(globalKey, global);
      if (globalWait > 0) return AiStudioBusy({ action, retryAfterSeconds: globalWait });

      counter.hit(globalKey, global);
      return { remaining: counter.hit(accountKey, perAccount) };
    },
  };
}

/** The one limiter the studio router uses. */
export const aiCallLimiter = createAiCallLimiter();
