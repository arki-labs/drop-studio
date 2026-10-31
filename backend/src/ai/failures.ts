import { z } from '@arki/contracts';
import { defineFailure } from '@arki/failure';

import { AI_PROVIDERS } from './providers';

/**
 * The expected ways an AI step can fail. They are returned, never
 * thrown, and the browser revives them from the oRPC error (`reviveRpcError`)
 * to pick the screen: set up a provider, or retry.
 *
 * This file imports nothing server-only, so the web app can import it.
 */

/** Why the configured provider cannot be used. */
export const PROVIDER_PROBLEMS = ['unreachable', 'model_missing', 'missing_key'] as const;

/** No usable model provider: the studio shows the "set up a provider" screen. */
export const AiProviderMissing = defineFailure('ai.provider_missing', {
  status: 503,
  data: z.object({
    provider: z.enum(AI_PROVIDERS),
    model: z.string(),
    problem: z.enum(PROVIDER_PROBLEMS),
  }),
  message: 'No AI provider is ready ({provider}, {model}: {problem})',
  remediation: 'Start Ollama and pull the model, or set LLM_PROVIDER=openai and OPENAI_API_KEY.',
});
export type AiProviderMissing = ReturnType<typeof AiProviderMissing>;

/** The provider answered, but not with output the schema accepts (or the call broke mid-way). */
export const AiGenerationFailed = defineFailure('ai.generation_failed', {
  status: 502,
  data: z.object({ provider: z.enum(AI_PROVIDERS), model: z.string(), reason: z.string() }),
  message: '{provider}/{model} did not produce a usable answer: {reason}',
  remediation: 'Try again. A small local model sometimes answers in the wrong shape.',
});
export type AiGenerationFailed = ReturnType<typeof AiGenerationFailed>;

/** The studio actions that call a model, each with its own per-account budget (`ai/call-limit.ts`). */
export const AI_CALL_ACTIONS = ['generate', 'suggest'] as const;
export type AiCallAction = (typeof AI_CALL_ACTIONS)[number];

/** One account made too many model calls in the current window: the cost guard said no, and no model was called. */
export const AiCallLimitReached = defineFailure('ai.call_limit_reached', {
  status: 429,
  data: z.object({
    action: z.enum(AI_CALL_ACTIONS),
    limit: z.number().int().positive(),
    retryAfterSeconds: z.number().int().positive(),
  }),
  message: 'You reached the limit of {limit} {action} calls for now. Try again in {retryAfterSeconds} seconds.',
  remediation: 'Wait for the window to pass. The limit keeps one account from running up model cost.',
});
export type AiCallLimitReached = ReturnType<typeof AiCallLimitReached>;

/** Every merchant together made too many model calls in the current window: the studio-wide cap said no, and no model was called. */
export const AiStudioBusy = defineFailure('ai.studio_busy', {
  status: 503,
  data: z.object({ action: z.enum(AI_CALL_ACTIONS), retryAfterSeconds: z.number().int().positive() }),
  message: 'The studio is busy. Try again in {retryAfterSeconds} seconds.',
  remediation: 'Wait for the window to pass. The cap keeps the whole demo inside its model budget.',
});
export type AiStudioBusy = ReturnType<typeof AiStudioBusy>;
