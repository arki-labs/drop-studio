# Journeys

The named paths through Drop Studio. Each one has a Playwright spec, a reset command and a captured
`dot explain --json` / `dot doctor --json` (refresh them with `bun run journeys:capture`). The format is the
demo bar's scenario contract (`docs/arki/demos.md` § 4 in the arki monorepo).

E2E: `bun run e2e` builds the app and runs every journey on its own port and its own database
(`playwright.config.ts`). J1 and J2 use a fake Ollama (`scripts/fake-ollama.ts`): the model is stubbed at
its HTTP boundary, and `@arki/ai`, the schema check, the database and the X-ray all run for real.
`E2E_LIVE_LLM=1 bun run e2e` adds J1 on the real local model.

## J1 Brief to storefront

**Setup:** Ollama running with `gemma4:latest` installed (`ollama pull gemma4`), or `LLM_PROVIDER=openai`
with `OPENAI_API_KEY`. Then `bun run reset`, then `bun dev`. Start as the merchant at `/studio`.
**Steps:** write a brand brief (20+ characters), press "Generate collection", edit a name or a price on the
draft, press "Publish to the shop", open the shop.
**Expected:** the draft has 3–5 products with integer-cent prices. After publishing, the storefront lists
them with the edits. The X-ray shows `ai.collection.generate` with an `ai.call` event (provider, model,
tokens, cost) and `studio.publish` with its SQL.
**Failure case:** the model answers in the wrong shape (for example a price of `34.5`). The studio says "The
draft did not come back in a usable shape", shows the reason and a "Try again" button. Nothing is saved.
**Reset:** `bun run reset`.
**Captured:** [`j1.explain.json`](./journeys/j1.explain.json), [`j1.doctor.json`](./journeys/j1.doctor.json).
**E2E:** `e2e/j1-brief-to-storefront.spec.ts` (fake provider, passes),
`e2e/j1-live.spec.ts` (real model, opt-in; skips with the reason when the model is missing).

## J2 See the AI call in the X-ray

**Setup:** as J1. Open the X-ray rail (header button).
**Steps:** write a brief and press "Suggest ideas".
**Expected:** two or three suggestions appear, each with "Add to brief". The call goes through the demo's
server, never from the browser to a provider. The latest receipt shows `rpc.studio.suggest` →
`ai.brief.suggest` (chip `arki/ai`) with a row like
`ai.call ollama/gemma4:latest · 98 in · 558 out tokens · $0.00 (local)`. A hosted model shows its list price.
**Failure case:** the suggestion call fails. A red line says "No ideas this time" with the reason; the brief
is untouched.
**Reset:** `bun run reset` (suggestions store nothing).
**Captured:** [`j2.explain.json`](./journeys/j2.explain.json), [`j2.doctor.json`](./journeys/j2.doctor.json).
**E2E:** `e2e/j2-xray.spec.ts`.

## J3 No provider: set one up

**Setup:** stop Ollama, or start with `OLLAMA_BASE_URL=http://127.0.0.1:9 bun dev`. Open `/studio`.
**Steps:** read the screen, press "Check again".
**Expected:** a "Set up a provider" screen says what is missing (Ollama not answering, the model not
installed, or no OpenAI key) and how to fix it. There is no brief form and no draft. The shop still works.
**Failure case:** the provider disappears after the page loaded. Pressing "Generate collection" returns
`ai.provider_missing`, and the studio switches to the setup screen instead of showing an error.
**Reset:** start Ollama again; nothing to clean up.
**Captured:** [`j3.explain.json`](./journeys/j3.explain.json), [`j3.doctor.json`](./journeys/j3.doctor.json).
Doctor reports every plugin `ok` here too: the model provider is not a DOT plugin, so doctor cannot see it
(lib-gaps #28).
**E2E:** `e2e/j3-provider-missing.spec.ts`.
