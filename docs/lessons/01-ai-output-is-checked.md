# Lesson 1: AI output is checked by a schema, and a bad answer is a failure

Journey: [J1 Brief to storefront](../journeys.md#j1-brief-to-storefront).

A model is asked for JSON. It does not always send the JSON you asked for. A small local model may write a
price as `34.5` when the shop stores integer cents. Drop Studio never saves an answer like that. The answer
is parsed with a Zod schema, and an answer that fails the schema becomes a returned failure.

## 1. The shape is written once

The schema is the prompt's contract and the database's guard at the same time. The merchant's edits are
checked by the same schema when they publish.

```ts from="backend/src/features/studio/types.ts#collection-schema"
/**
 * One product the model drafts and the merchant edits. It is both the shape
 * the model is asked for and the shape `publish` accepts, so a value the
 * merchant sends back is checked by the same rules as the model's answer.
 */
export const draftProductSchema = z.object({
  name: z.string().trim().min(2).max(60),
  tagline: z.string().trim().min(4).max(140),
  description: z.string().trim().min(10).max(600),
  category: productCategorySchema,
  /** Integer euro cents, like every price in the catalog. */
  priceCents: z.number().int().min(100).max(100_000),
  material: z.string().trim().min(2).max(80),
  colorway: z.string().trim().min(2).max(60),
});
export type DraftProduct = z.infer<typeof draftProductSchema>;

/** What the generation step must return. Anything else is a failure, not a draft. */
export const generatedCollectionSchema = z.object({
  title: z.string().trim().min(2).max(80),
  products: z.array(draftProductSchema).min(3).max(5),
});
export type GeneratedCollection = z.infer<typeof generatedCollectionSchema>;
```

## 2. One AI step: probe, ask, parse, return

`generateStructured` checks that a provider is ready, then asks `@arki/ai` for output in the schema's shape.
`@arki/ai` shows the model the schema's JSON Schema and parses the answer with the Zod schema. When the
answer does not pass, `@arki/ai` throws. `attempt` from `@arki/failure` turns that throw into a returned
`AiGenerationFailed`. The caller cannot use the result until it has handled that failure.

```ts from="backend/src/ai/generate.ts#generate-structured"
/**
 * One AI step: check the provider, ask for JSON in the schema's shape, and
 * parse the answer with that schema. `@arki/ai` throws when the model's JSON
 * does not pass the schema (or the call breaks); `attempt` turns that throw
 * into a returned `AiGenerationFailed`, so the caller must handle it and no
 * half-valid output ever reaches the database.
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
      const output = await attempt(
        () =>
          llm.generateStructuredData(request.prompt, request.schema, {
            systemPrompt: request.system,
            ...(request.signal ? { signal: request.signal } : {}),
          }),
        cause => AiGenerationFailed({ provider, model, reason: reasonOf(cause) }),
      );
      if (AiGenerationFailed.is(output)) span.setStatus({ code: SpanStatusCode.ERROR, message: output.message });
      span.end();
      return output;
    },
  );
}
```

## 3. What the merchant sees

The oRPC procedure hands the result to `orThrowRpc`. The failure reaches the browser as a typed error with
its data, and the studio shows "The draft did not come back in a usable shape", the reason, and a "Try
again" button. Nothing is stored. The X-ray shows the `ai.collection.generate` span in red.

Try it: the fake provider (`scripts/fake-ollama.ts`) answers with decimal prices when the brief contains
`INVALID`. `e2e/j1-brief-to-storefront.spec.ts` and `backend/src/features/studio/studio.test.ts` both check
that nothing is saved.
