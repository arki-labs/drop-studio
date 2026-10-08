# Astra blind review — Phase 1 (2026-10-08)

Reviewer: `gpt-6-astra` (reasoning: ultra), read-only, no prior review seen. Brief: correctness of the X-ray pipeline, flexibility for Phases 2–5, code quality, library gaps, demo impact. Outcome and what was done about each finding: `docs/plan/phase-1.md` § Review outcome.

## P1 (must fix before Phase 1 gate)

- **Client navigation does not produce one receipt per action.** [web/src/lib/orpc/client.tsx:36](../../web/src/lib/orpc/client.tsx:36): browser RPCs carry no shared trace context, so `/shop` can produce separate list/category receipts. Intent preloading traces hover; cached navigation produces nothing. **Fix:** create an explicit browser navigation/action span, propagate it to RPCs, and record prefetch/cache-hit outcomes.

- **SSR constructs an outbound request from an untrusted origin and forwards cookies.** [web/src/lib/orpc/client.tsx:18](../../web/src/lib/orpc/client.tsx:18): the Node adapter derives the request URL from `Host`; directly exposing this server permits Host-directed SSRF through `/shop`. Lines 32–39 forward cookies to that destination. **Fix:** use an in-process server client or a configured, trusted internal origin.

- **Missing visitor context makes telemetry public.** [backend/src/xray/processor.ts:95](../../backend/src/xray/processor.ts:95): an unattributed span defaults to `SYSTEM_VISITOR`, whose contents are broadcast to everyone. One context-propagation failure becomes a disclosure. **Fix:** require explicit public/system visibility; drop or privately quarantine unattributed spans. Only deliberately public boot telemetry belongs in the shared bucket.

- **The server’s “bounded” store grows without bound across visitors.** [backend/src/xray/store.ts:19](../../backend/src/xray/store.ts:19): capacity limits each bucket, but populated buckets never expire, even after disconnect. **Fix:** add inactive-visitor TTL/LRU eviction, global byte/span limits, and subscriber limits. Retention must bound the process, not merely one visitor.

- **The browser’s 80-trace limit only hides retained data.** [web/src/components/xray/client-store.ts:98](../../web/src/components/xray/client-store.ts:98): `slice()` limits the snapshot while `spansByTrace` retains everything and rebuilds all history on every event. A probe displayed 80 traces while retaining 100. **Fix:** evict backing maps, bound spans/bytes, and rebuild only changed traces.

- **SSE bypasses every retention limit.** [web/src/routes/api/xray/stream.ts:25](../../web/src/routes/api/xray/stream.ts:25): unconditional `enqueue()` accumulates events and heartbeats when a socket stops draining. **Fix:** enforce a queued-byte/event budget, disconnect slow consumers, and recover through snapshots. Also handle already-aborted requests before registering listeners; the current handler still subscribes them.

- **Boot telemetry belongs exclusively to the first visitor.** [backend/src/core/context.ts:14](../../backend/src/core/context.ts:14): lazy `app.boot()` inherits that request’s visitor and trace. Boot becomes part of its request receipt; subsequent visitors receive no boot waterfall. **Fix:** boot under an explicit root context with deliberate system visibility, and classify boot through metadata rather than span-name inference.

- **Redaction does not redact sensitive values.** [backend/src/xray/processor.ts:28](../../backend/src/xray/processor.ts:28): key filtering preserves `url.query="token=…"`, exception messages/stacks, and raw `statusMessage`; arrays bypass string limits. All reproduced in an isolated probe. **Fix:** allowlist public telemetry fields, redact query parameters structurally, sanitize errors, and apply size limits to every serialized field.

- **Tailwind is scanning a nonexistent UI package directory.** [web/src/styles/global.css:12](../../web/src/styles/global.css:12): the path resolves under `web/node_modules`, while the package is hoisted to root `node_modules`. Existing production CSS lacks library button utilities including `h-9` and `text-primary-foreground`. **Fix:** correct source registration and verify emitted component utilities.

- **External adoption remains an unpassed gate.** [arki.deps.json:13](../../arki.deps.json:13): manifests still require global `link:` registrations, and five dependencies have no registry version. This is acknowledged unfinished work, not a new discovery. **Fix:** publish the required fixes, switch manifests and lockfile, then run the gate from a clean clone outside the monorepo.

## P2 (fix in Phase 2)

- **Adding `visitorId` to context does not create tenant isolation.** [backend/src/core/context.ts:34](../../backend/src/core/context.ts:34): globally memoized repositories perform unscoped queries, and product slugs are globally unique. **Fix:** resolve `SandboxScope { id, generation }`, bind repositories per request/job, scope all queries and constraints, and generation-check writes after reset. Expose scoped operations instead of unrestricted `ctx.db`.

- **Repositories are tied to PGlite and exclude transactional composition.** [backend/src/features/catalog/repository.ts:9](../../backend/src/features/catalog/repository.ts:9): the constructor requires the concrete database type. Checkout needs stock, order events, and outbox writes in one transaction. **Fix:** accept a compatible database/transaction query handle and use existing `@arki/db` `createUnitOfWork`.

- **Database rows are being treated as public product contracts.** [backend/src/features/catalog/api/catalog.router.ts:8](../../backend/src/features/catalog/api/catalog.router.ts:8): returning complete rows will automatically expose future supplier costs, tenant fields, or merchant drafts. **Fix:** introduce explicit shopper DTO schemas and select/map their fields separately from storage models.

- **The application has no runtime lifecycle owner.** [backend/src/core/context.ts:14](../../backend/src/core/context.ts:14): production only calls `boot()`. Queue workers start in the queue plugin’s `start` hook; shutdown never stops/disposes services. Rejected `once()` promises also poison subsequent requests. **Fix:** let a Nitro lifecycle adapter own startup/shutdown and an explicit startup-failure policy.

- **A receipt is currently just an inferred grouping of finished spans.** [backend/src/xray/types.ts:20](../../backend/src/xray/types.ts:20): there is no action identity, running state, sandbox generation, span links, or completeness marker. Linked job traces, retries, resets, and truncated histories cannot be represented faithfully. **Fix:** add explicit receipt metadata and versioned lifecycle envelopes before integrating jobs; distinguish replay from new execution.

- **Clear makes the server and browser disagree.** [web/src/components/xray/client-store.ts:76](../../web/src/components/xray/client-store.ts:76): the server preserves shared spans, but the client deletes everything on `clear`; boot reappears only after reconnect. **Fix:** send a replacement snapshot or scope-qualified clear event.

- **Production persistence defaults inside disposable build output.** [backend/src/db.ts:12](../../backend/src/db.ts:12): the emitted bundle retains the `import.meta.url` calculation, placing data under `web/.output/.local/db`. Rebuilding can erase it; development and production use different catalogs. **Fix:** configure a stable absolute data directory outside `.output`.

- **Malformed cookies crash identity resolution.** [backend/src/xray/visitor.ts:24](../../backend/src/xray/visitor.ts:24): `ds_visitor=%` throws `URIError` before the request’s tracing/error boundary. **Fix:** treat decoding failures as invalid cookies and mint a replacement. Add malformed-cookie and header/cookie-precedence tests.

- **Package attribution and versions are incomplete even with metadata exports available.** [backend/src/xray/packages.ts:29](../../backend/src/xray/packages.ts:29): `db-migrations` falls back to the application package. SQL events carry no version, so their `@arki/db` chips cannot display one. **Fix:** use versioned package descriptors for spans and events, backed by a build-time manifest that survives bundling.

- **A failed dependency-mode switch partially rewrites the repo.** [scripts/arki-deps.ts:160](../../scripts/arki-deps.ts:160): manifests are written before unreleased dependencies are rejected at line 166. Failure leaves mixed registry/link dependencies. **Fix:** preflight the complete switch before applying any writes.

## P3 (nice to have)

- **The advertised typecheck skips root tooling.** [package.json:21](../../package.json:21): workspace filtering excludes the root project containing `scripts/`. **Fix:** run root `tsc --noEmit` before workspace checks. Its separate check passed during this review.

- **Blocked localStorage makes the rail impossible to close.** [web/src/components/xray/xray-provider.tsx:34](../../web/src/components/xray/xray-provider.tsx:34): failed writes are ignored, while reads always return `true`; the comment promising only lost persistence is wrong. **Fix:** retain an in-memory preference and persist opportunistically.

- **The seed-idempotency test does not exercise idempotency.** [backend/src/features/catalog/catalog.test.ts:26](../../backend/src/features/catalog/catalog.test.ts:26): reading twice cannot detect duplicate insertion when seeding twice. **Fix:** invoke seeding twice and assert insertion counts and final rows.

- **`DB_URL` advertises behavior that does not exist.** [backend/src/env.ts:8](../../backend/src/env.ts:8): the comment implies driver selection, but `dbOptions()` always uses PGlite. **Fix:** remove the unused setting until supported, or implement explicit driver selection.

- **Developer-facing references have already drifted.** [arki.deps.json:2](../../arki.deps.json:2): its schema file is missing; `backend/drizzle.config.ts:5` names nonexistent migration code; lib-gap #8 describes absent Vite options. **Fix:** repair these references and document that linked packages exporting `dist` still require builds/watchers.

## Library gaps

- **Correct #6: package metadata exports already exist in the reviewed libraries.** [docs/lib-gaps.md:13](../../docs/lib-gaps.md:13): runtime probes successfully resolved versions for DOT, DB, feature, UI, and design-systems. **Fix:** distinguish released/unreleased availability from missing APIs; track bundled metadata retention separately.

- **Narrow #14: per-job context enrichment already exists.** [docs/lib-gaps.md:21](../../docs/lib-gaps.md:21): queue middleware supports replacing context per execution. Static service construction is intentional. **Fix:** request reusable enqueue/consume trace-carrier middleware; keep sandbox-generation validation application-owned.

- **Keep #3 and #4: these are real instrumentation deficiencies.** [backend/src/xray/sql-logger.ts:15](../../backend/src/xray/sql-logger.ts:15): a logger cannot report query completion/failure, and DOT invokes hooks without activating their hook span. **Fix:** implement driver query spans in `@arki/db` and active hook contexts in DOT.

- **Extend #5 to accurate package/version provenance.** [backend/src/xray/packages.ts:12](../../backend/src/xray/packages.ts:12): hand-maintained plugin mappings already misattribute migrations; DOT also hardcodes instrumentation version `0.1.0` while its package is `0.4.1`. **Fix:** generate release metadata and attach it through library instrumentation.

- **Add a portable Tailwind consumption contract to `@arki/ui`.** [web/src/styles/global.css:12](../../web/src/styles/global.css:12): consumers currently depend on installation layout and internal source paths. **Fix:** export source registration or compiled component CSS and test a packed-package consumer.

- **Migration bundling belongs in DB tooling.** [scripts/bundle-migrations.ts:15](../../scripts/bundle-migrations.ts:15): converting migrations into deployable modules is reusable infrastructure. **Fix:** expose generation and freshness checking through `@arki/db`.

- **Do not invent gaps for repository scoping or transactions.** [backend/src/core/context.ts:36](../../backend/src/core/context.ts:36): `composeRepos` can already accept a structured factory argument, and `@arki/db` already provides `createUnitOfWork`. **Fix:** adopt those seams; keep visitor authorization, public redaction, and retention policy in the demo.

## Demo impact ideas

- **Reveal the waterfall immediately.** [web/src/components/xray/xray-rail.tsx:18](../../web/src/components/xray/xray-rail.tsx:18): everything starts collapsed, hiding the differentiator. **Change:** auto-expand the latest action until the visitor selects another; add “follow latest.”

- **Explain each action without AI.** [web/src/components/xray/xray-rail.tsx:153](../../web/src/components/xray/xray-rail.tsx:153): transport names undersell the available evidence. **Change:** show “Filtered to ceramics · 1 SQL query · 12 ms,” with technical names underneath; make cache hits visibly say “zero SQL.”

- **Make package claims inspectable now.** [web/src/components/xray/waterfall.tsx:137](../../web/src/components/xray/waterfall.tsx:137): chips identify packages but lead nowhere. **Change:** link package/function metadata to source at the deployed commit; the full editor can come later.

- **Put X-ray within reach on mobile.** [web/src/components/app-shell.tsx:20](../../web/src/components/app-shell.tsx:20): the rail follows the entire catalog below `lg`. **Change:** expose it as a bottom drawer so toggling it has an immediate visible result.

## What is good

- [backend/src/features.ts:8](../../backend/src/features.ts:8): one feature registry drives composition; repositories keep SQL out of procedures.
- [web/src/lib/orpc/client.tsx:29](../../web/src/lib/orpc/client.tsx:29): SSR forwards newly minted visitor identity and W3C context correctly; isolated concurrent propagation checks preserved both.
- [web/src/components/xray/client-store.ts:65](../../web/src/components/xray/client-store.ts:65): stable server snapshots avoid an obvious hydration mismatch. SSE snapshot/subscription setup is synchronous, so there is no demonstrated interleaving race there.

Validation: all three TypeScript projects passed with incremental writes disabled; lint and formatting passed. Ran isolated in-memory probes. No installs, servers, builds, edits, or full test-suite execution.
