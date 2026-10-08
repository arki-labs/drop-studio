# Flagship `@arki` demo — synthesis (Fable + Astra, blind, 2026-10-08)

Inputs: `ideas-fable.md`, `astra-out/ideas-astra.md`, package inventory, code checks.

## Where we converge

- **Merchant + shopper in one app.** Both picked a small brand's commerce OS where a visitor can be the operator or the customer. One shopper click creates real work on the operator side; that is the most framework surface per click.
- **Commerce as event streams.** Orders, listings and support threads are `event-sourcing` aggregates. Both want a scrubbable history.
- **X-ray first mechanism is the same thing.** Fable "Trace Rail" = Astra "Action receipts": a side panel that follows each click and shows packages + versions, trace waterfall, SQL, jobs, logs, emails, AI tokens/cost, and links each step to the source function.
- **Demo behaviour.** Per-visitor sandbox with reset + expiry, emails to a visible outbox, Stripe sandbox, AI budget caps, three guided entry paths.
- **Same gap list.** No usage ledger (`meter` is analytics), no email capture provider, no image generation in `ai`, `payments` checkout is subscription-only, `sitekit`/template are monorepo-coupled, `formats` PDF is browser-only, `dot` spans cover lifecycle hooks but business ops need adapter instrumentation.

## Where we differ, and the merge

| Topic              | Fable                                                                                                              | Astra                                                                                           | Merged                                                                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spine of the story | Store + back office, start from the catalog                                                                        | **Brief → collection → storefront → order**, start from uploaded documents                      | Astra's spine. "Supplier PDF beside finished collection" is the better before/after screenshot, and it front-loads the AI story. Keep Fable's two-sided navigation. |
| X-ray #2           | **Blueprint mode (Cmd+.)**: overlay labels every UI region with the package that renders/serves it; click → source | Living architecture map from DOT manifest                                                       | Blueprint first (cheap: `data-arki` attribute convention), architecture map later (needs DOT manifest export).                                                      |
| Chaos              | —                                                                                                                  | **Failure laboratory**: inject timeout / failed job / duplicate webhook, watch retries + dedupe | Adopt. Strong video moment and a real `resilience` + idempotency test.                                                                                              |
| Narrator           | AI explains the trace in plain English                                                                             | —                                                                                               | Keep as last phase. Dogfoods `ai` on x-ray data.                                                                                                                    |
| Reset safety       | expiry via `schedule`                                                                                              | **generation id** on the sandbox so stale jobs/webhooks cannot write into a reset workspace     | Adopt generation id.                                                                                                                                                |
| Usage metering     | "new lib, maybe `@arki/usage`"                                                                                     | `@arki/usage`: reserve → settle → cancel, with ceilings                                         | Adopt Astra's shape. Reserve before the provider call.                                                                                                              |

## The pick

**Drop Studio** (working name). A brand uploads a brand book and supplier spec sheets. The AI extracts typed product records with citations, proposes a collection, generates campaign imagery in background jobs, and prepares a storefront. The merchant approves the launch. Visitors flip to shopper mode and buy with a Stripe test card. Every step is x-rayed.

Video moments: (1) PDF → editable catalog rows with source citations; (2) "which products fit this brief?" answered with citations; (3) semantic search finds alternatives; (4) campaign images land as jobs finish; (5) approve → storefront appears; (6) checkout → order events, receipt in outbox, full trace; (7) Cmd+. blueprint overlay; (8) "break a job" → retries + dedupe on screen; (9) reset while a job is pending, nothing leaks.

## X-ray layer, build order

1. **Action receipts / Trace Rail.** OTel SDK registered before DOT boots; custom `SpanProcessor` → visitor-scoped, redacted ring buffer → SSE → rail. Each span tagged with `arki.package` + version. Click a step → read-only source viewer (`code-editor`) at the deployed commit.
2. **Blueprint overlay.** `data-arki="pkg:symbol"` attributes + one React context; Cmd+. dims the UI and labels regions; click → same source viewer.
3. **Event time machine.** Scrub any aggregate's history; projections re-render per step. Playback reads recorded history; "Run again" is a fresh sandbox run.
4. **Failure laboratory.** Chaos switches on the operator side.
5. **Architecture map** from DOT manifest + observed edges, lit by live spans.
6. **Narrator** (`ai` over the trace JSON).

## Phases (each demoable; each releases what it consumes)

| #   | Demo                                                                                                              | New `@arki/*` surface                                    | Releases needed first                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Separate repo deployed; seeded catalog; one traced action; Trace Rail live                                        | dot, feature, http, db, contracts, env, log + UI shell   | `ui`, `design-systems`, `icons`, `theme`, `react-hooks`, `tanstack-start` (or a slim shell); config packages (`tsconfig`, eslint) |
| 2   | Merchant/shopper sandboxes; cart; Stripe test checkout; orders as events; outbox receipts; reset with pending job | auth, kv, clock, event-sourcing, queue, payments, emails | `auth`, `queue`, `payments`, `emails`, `schedule`                                                                                 |
| 3   | Uploads → queued extraction → typed products; embeddings; semantic search; cited chat; AI credits                 | fs, ai, chat-ui, text-embeddings, usage                  | `fs`, `ai`, `chat-ui`, `text-embeddings`, new `usage`                                                                             |
| 4   | Campaign images; editable copy; merchant plans                                                                    | images, rich-text                                        | `images`, `rich-text`                                                                                                             |
| 5   | Blueprint, time machine, failure lab, architecture map, narrator                                                  | resilience, meter, code-editor                           | `code-editor`, `meter`                                                                                                            |

## Lib work this will force (verified in code)

- `turbo/.../start/src/config.ts:10-14` + `@arki/sitekit/projects` — app identity comes from a private registry and throws otherwise. Config must become caller-owned. First thing Phase 1 hits.
- `payments/src/core/providers/stripe-provider.ts:415` — `mode: 'subscription'`, one price, qty 1. Needs one-time cart checkout + idempotency + webhook claims.
- `emails/src/providers/types.ts` — `send()` seam is clean; add a capture/outbox provider with visitor scope, list, reset.
- `ai/src/vector-search/factory.ts` — providers are `mock | qdrant` only; consider a pgvector provider so the demo needs one database.
- `formats/src/pdf.ts` — browser-only; server extraction needed for ingestion jobs.
- `meter` is analytics; build `@arki/usage` (reserve/settle/cancel/ceilings).
- `dot/src/kernel/otel.ts` — spans for hooks/actions exist; add `arki.package` attribution + a documented in-process processor recipe; business ops need adapter spans in db/kv/queue/http.
- `queue/src/dot.ts:350` — context built once; request id, trace context and sandbox generation go in per-job middleware.
- `ai` has no image generation; add a provider adapter.
- Every package depends on monorepo-only `@arki/tsconfig` / eslint configs; external repo needs published or local equivalents.
