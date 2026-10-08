# Phase 1 — Prove external adoption + the first X-ray

Decided 2026-10-08. Concept, design system and dev mode: see [concept.md](../concept.md).

## Goal

A separate repo boots on `@arki/*`, shows a seeded catalog, and the X-ray rail streams the real
DOT trace of every click. Nothing else. If this phase is convincing, every later phase only adds
surface area.

## Demoable result

1. `bun install && bun dev` on a clean machine, no services.
2. `/` — three entry paths. `/shop` — the Fathom Goods catalog, filter by category. `/shop/:slug` —
   a product.
3. The right-hand X-ray rail shows one _receipt_ per navigation: the HTTP span, the oRPC
   procedure span, the SQL it ran, the packages involved (with versions), timings. Boot shows
   the DOT phases and each plugin hook.

## Decisions

| Topic               | Decision                                                                             | Why                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| App shape           | `web` (TanStack Start) imports `backend` as a library; one process                   | Same as the arki app template. One deploy unit for a demo.                                                                                      |
| Design system       | atelier, consumed directly from `@arki/design-systems` + `@arki/ui`                  | Founder choice. `@arki/sitekit` is skipped: it drags 12 private packages and a private project registry (see lib-gaps).                         |
| Database            | `@arki/db` PGlite driver, data under `.local/db`, drizzle migrations applied at boot | Zero-setup demo. Postgres lands in Phase 2 with the per-visitor sandbox design.                                                                 |
| Backend composition | `defineApp('drop-studio').use(db).use(migrations).useAll(plugs(features))`           | Real DOT app, so DOT spans are real.                                                                                                            |
| X-ray transport     | OTel `NodeTracerProvider` + custom `SpanProcessor` → per-visitor ring buffer → SSE   | No collector, no mock. Visitor id travels in OTel context; SSR → oRPC hop is propagated with W3C `traceparent`, so one navigation is one trace. |
| `@arki` dev mode    | `link:` to the monorepo; `npm` at the phase gate (`scripts/arki-deps.ts`)            | Founder choice.                                                                                                                                 |

## Gate (all must be true)

- [ ] `bun run arki:npm` succeeds (requires releasing `ui`, `design-systems`, `icons`, `theme`, `react-hooks`, and `db` with the new `./migrate` subpath).
- [ ] The whole gate runs from a **clean clone outside the workspace** (e.g. `/tmp`), so nothing can resolve through the monorepo's `node_modules` by accident (lib-gaps #8).
- [x] `bun run typecheck && bun run lint && bun run test && bun run format` pass (2026-10-08, link mode).
- [x] `bun run build` produces a runnable `.output`; `node web/.output/server/index.mjs` serves `/shop` with CSS and seeded data; migrations run from the bundled module (2026-10-08).
- [x] Visiting `/shop` produces one receipt with ≥ 1 `rpc.*` span carrying ≥ 1 `db.query` event (2026-10-08, dev and production build).
- [x] Blind Astra review of the repo has no open P1 (2026-10-08, see § Review outcome). The one remaining P1 is the npm gate above.
- [x] `docs/lib-gaps.md` updated with everything hit in this phase (#1–#21, 2026-10-08).

## Review outcome (Astra, 2026-10-08)

Full text: `docs/reviews/2026-10-08-astra-phase-1.md`. Every finding was verified against the code before acting.

Fixed in Phase 1:

- One receipt per page view in the browser: each client navigation mints a `traceparent` (`web/src/lib/navigation-trace.ts`).
- SSR → `/api/orpc` hop uses the process's own loopback origin (`SELF_ORIGIN` override), never the request's `Host`.
- Spans without a visitor are dropped, not shared; boot runs explicitly as the `system` visitor in its own trace.
- Server store bounded per visitor (600 spans) and overall (200 visitors, idle-first eviction); client store evicts past 80 traces and rebuilds only the changed trace; SSE drops consumers with more than 256 unread chunks and refuses already-aborted requests.
- Query-string parameters named like secrets are redacted; arrays and status messages are clipped.
- Tailwind scans the installed `@arki/ui` (repo-root `node_modules`); component utilities are emitted.
- Malformed visitor cookies mint a new id instead of throwing; `db-migrations` attributed to `@arki/db`; `PGLITE_DATA_DIR` resolves against cwd (absolute in production); `DB_URL` removed until Phase 2; `arki-deps` writes nothing until every package has a specifier; root `scripts/` typechecked; the seed test seeds twice; the rail follows the latest receipt and "Latest" returns to following; the rail can be closed when storage is blocked.

Carried to Phase 2 (design seams, not bugs):

- Tenant isolation: `SandboxScope { id, generation }` resolved per request/job; repositories bound per request through `composeRepos`' factory argument; all queries and unique constraints scoped; generation-checked writes after reset.
- Repositories accept a transaction handle (`@arki/db` `createUnitOfWork`) so checkout writes stock, order events and outbox in one transaction.
- Shopper DTOs separate from storage rows (supplier cost and drafts must never leak through full-row selects).
- A runtime lifecycle owner (Nitro hooks): startup failure policy, `dispose()` on shutdown, no poisoned `once()`.
- Receipt metadata — action identity, running state, sandbox generation, span links, completeness marker — before jobs are integrated.
- `clear` sends a replacement snapshot (the server keeps system spans; the client currently drops everything until reconnect).
- Boot classified by metadata (`dot.*` attributes), not by span-name prefix.
- Demo impact: a plain-language line per receipt ("Filtered to ceramics · 1 SQL query · 12 ms"), package chips linking to source at the deployed commit, X-ray as a bottom drawer below `lg` — all through the Claude Design round.

Open and unexplained: lib-gaps #21 (boot under `ROOT_CONTEXT` plus a context value stalls under vitest).

## Out of scope (Phase 2+)

Auth, sandboxes and reset, cart, payments, emails, queue, AI, Blueprint overlay, time machine,
failure lab, deploy. See concept.md for the phase table.
