# Lesson 2: how the X-ray says which package did the work

Journey: [J2 See the AI call in the X-ray](../journeys.md#j2-see-the-ai-call-in-the-x-ray).

Every row in the X-ray rail carries a package chip: `arki/db` on a SQL query, `arki/ai` on a model call. The
chip comes from OpenTelemetry attributes, not from guessing at file names.

## 1. The event names its package

When a model call ends, the AI SDK under `@arki/ai` fires a telemetry event. Drop Studio listens and adds an
`ai.call` event to the active span: provider, model, token counts and cost. The `arki.package` attribute
names `@arki/ai`.

```ts from="backend/src/ai/telemetry.ts#ai-call-event"
/**
 * Report every model call to the X-ray rail as an `ai.call` event on the
 * active span: provider, model, token counts and cost.
 *
 * `@arki/ai` does not hand usage back to its caller and only emits spans when
 * an OTLP endpoint is configured (lib-gaps #22), so the demo registers an AI
 * SDK telemetry integration through `@arki/ai/sdk`. The `arki.package`
 * attribute is what files the event under `@arki/ai` in the rail.
 *
 * Attribute names avoid the word "token": the X-ray redactor drops any key
 * that contains it.
 */
export function startAiTelemetry(): void {
  const g = globalThis as TelemetryGlobal;
  if (g[REGISTERED_KEY]) return;
  registerTelemetry({
    onLanguageModelCallEnd(event) {
      const input = event.usage.inputTokens ?? 0;
      const output = event.usage.outputTokens ?? 0;
      const cost = costOf(event.provider, event.modelId, input, output);
      trace.getActiveSpan()?.addEvent('ai.call', {
        'arki.package': '@arki/ai',
        'gen_ai.system': event.provider,
        'gen_ai.request.model': event.modelId,
        'ai.usage.input': input,
        'ai.usage.output': output,
        'ai.cost.usd': cost.usd,
        'ai.cost.basis': cost.basis,
        'ai.finish_reason': event.finishReason,
        'ai.response_ms': Math.round(event.performance.responseTimeMs),
      });
    },
  });
  g[REGISTERED_KEY] = true;
}
```

## 2. The rail reads the attributes in order

The span processor runs `attributePackage` on every span and every event. An explicit `arki.package` wins.
Next comes the DOT plugin name, which maps to the package that ships it. Last comes the OTel instrumentation
scope.

```ts from="backend/src/xray/packages.ts#attribute-package"
export function attributePackage(attributes: XrayAttributes, scope: string, spanName: string): string {
  const explicit = attributes['arki.package'];
  if (typeof explicit === 'string') return explicit;

  const plugin = attributes['dot.plugin.name'];
  if (typeof plugin === 'string') return PLUGIN_PACKAGES[plugin] ?? APP_PACKAGE;

  if (spanName.startsWith('dot.') || scope === '@arki/dot') return '@arki/dot';
  return scope;
}
```

## 3. What you see

Open the studio, write a brief and press "Suggest ideas". The latest receipt in the rail shows
`rpc.studio.suggest`, inside it `ai.brief.suggest`, and on it a row like
`ai.call ollama/gemma4:latest · 98 in · 558 out tokens · $0.00 (local) · arki/ai`. A local model costs
nothing per token. A hosted model shows its list price, or "default-rate" when `@arki/ai` has no price for it.
