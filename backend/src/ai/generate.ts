import { SpanStatusCode, trace } from '@opentelemetry/api';

import type { z } from '@arki/contracts';
import { createLLMProvider, isProviderFailure } from '@arki/ai';
import { isFailure } from '@arki/failure';

import { env } from '../env';
import { AiGenerationFailed } from './failures';
import { probeProvider } from './probe';

const tracer = trace.getTracer('@drop-studio/backend');

const MAX_REASON = 300;

export type GenerateRequest<S extends z.ZodType> = {
  /** Names the X-ray span: `ai.<step>`. */
  readonly step: string;
  readonly system: string;
  readonly prompt: string;
  /** The shape the answer must have. The model is shown it, and its answer is parsed with it. */
  readonly schema: S;
  readonly signal?: AbortSignal;
};

function reasonOf(text: string): string {
  return text.length > MAX_REASON ? `${text.slice(0, MAX_REASON)}…` : text;
}

// #region generate-structured
/**
 * One AI step: check the provider, ask for JSON in the schema's shape, and
 * parse the answer with that schema. `@arki/ai` returns a `ProviderFailure`
 * when the model's JSON does not pass the schema (or the call breaks); it
 * becomes a returned `AiGenerationFailed` carrying the failure's code and
 * message, so the caller must handle it and no half-valid output ever
 * reaches the database.
 */
export async function generateStructured<S extends z.ZodType>(request: GenerateRequest<S>) {
  const ready = await probeProvider();
  if (isFailure(ready)) return ready;
  const { provider, model } = ready;

  return tracer.startActiveSpan(
    `ai.${request.step}`,
    { attributes: { 'arki.package': '@arki/ai', 'gen_ai.system': provider, 'gen_ai.request.model': model } },
    async span => {
      const llm = createLLMProvider({
        provider,
        model,
        ...(provider === 'ollama' ? { baseURL: env.OLLAMA_BASE_URL } : {}),
        temperature: 0.6,
        maxRetries: 0,
      });
      const answer = await llm.generateStructuredData(request.prompt, request.schema, {
        systemPrompt: request.system,
        ...(request.signal ? { signal: request.signal } : {}),
      });
      if (!isProviderFailure(answer)) {
        span.end();
        return answer;
      }
      const failed = AiGenerationFailed({ provider, model, reason: reasonOf(`${answer.code}: ${answer.message}`) });
      span.setStatus({ code: SpanStatusCode.ERROR, message: failed.message });
      span.end();
      return failed;
    },
  );
}
// #endregion generate-structured
