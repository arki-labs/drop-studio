# @arki upgrade, 2026-10-21

Upgrade Drop Studio from the `@arki` versions it was built on to the current
workspace versions (the release candidates). Plan task: T4.3 steps 1–4 in
`docs/plans/2026-10-17-arki-now-tier.md` of the arki monorepo.

## Start state

- Demo commit: `fb7af36b92567886c3f8b800d08a46c286492c96`
- Manifests were committed in link mode (`link:@arki/<name>`), but the links
  pointed at an older monorepo layout: `packages/feature`, `packages/assert`
  and `packages/ui/base` no longer exist.
- `bun scripts/arki-deps.ts status`:

```text
backend  @arki/assert             link:@arki/assert
backend  @arki/contracts          link:@arki/contracts
backend  @arki/db                 link:@arki/db
backend  @arki/dot                link:@arki/dot
backend  @arki/env                link:@arki/env
backend  @arki/feature            link:@arki/feature
backend  @arki/log                link:@arki/log
backend  @arki/ts                 link:@arki/ts
web      @arki/design-systems     link:@arki/design-systems
web      @arki/theme              link:@arki/theme
web      @arki/ui                 link:@arki/ui
```

| Package              | Pinned in `arki.deps.json` | Workspace now                                                                                     |
| -------------------- | -------------------------- | ------------------------------------------------------------------------------------------------- |
| @arki/assert         | 0.0.3                      | 0.1.0 in the candidates; its folder is deleted in the workspace working tree; never imported here |
| @arki/contracts      | 0.0.4                      | 0.2.0                                                                                             |
| @arki/db             | 0.1.9                      | 0.4.0                                                                                             |
| @arki/dot            | 0.4.1                      | 0.7.0                                                                                             |
| @arki/env            | 0.0.8                      | 0.1.0                                                                                             |
| @arki/feature        | 0.0.2                      | removed; API moved into `@arki/dot`                                                               |
| @arki/log            | 0.0.3                      | 0.2.0                                                                                             |
| @arki/ts             | 0.0.3                      | 0.0.4                                                                                             |
| @arki/design-systems | 0.1.1                      | 0.1.3                                                                                             |
| @arki/icons          | 0.1.1                      | 0.1.2 (path `icons`, was `ui/icons`)                                                              |
| @arki/react-hooks    | 0.1.1                      | 0.1.2 (path `react-hooks`, was `react/hooks`)                                                     |
| @arki/theme          | 0.2.1                      | 0.2.2                                                                                             |
| @arki/ui             | 0.1.4                      | 0.1.6 (path `ui`, was `ui/base`)                                                                  |

## Effort log

Each failed check and its repair, in order.

1. **Link mode pointed at folders that no longer exist.** `arki.deps.json`
   listed `feature`, `assert`, `ui/base`, `ui/icons` and `react/hooks`.
   Repair: paths now `ui`, `icons`, `react-hooks`; `@arki/feature` and
   `@arki/assert` removed from `arki.deps.json` and `backend/package.json`
   (`@arki/assert` was declared but never imported); the landing page's
   "running on" list drops `@arki/feature`. Every pin set to the workspace
   version. `@arki/failure` 0.1.0 added for `orThrow`. `bun run arki:link`
   then exited 0.
2. **`@arki/feature` imports (4 files).** The package merged into
   `@arki/dot/feature` in dot 0.6.0. Repair: `defineFeature` → `feature`,
   `composeRouter` / `composeRepos` from `@arki/dot/feature`, and
   `.useAll(plugs(features))` → `.features(features)` (`plug`/`plugs` are gone;
   the builder mounts features itself).
3. **`createLogger` removed (log 0.1.0).** Repair: `getLogger`.
4. **Backend typecheck, run 1: 3 errors.**
   - `dbMigrations` is not in `@arki/db/migrate` (moved to `@arki/db/dot`).
   - `createIdFactory<'prd', ProductId>` takes one type argument now (db 0.4.0).
     The hand-written branded `ProductId` is gone; `ProductId` is
     `IdOf<typeof productIdFactory>` from `@arki/contracts`.
   - `productIdFactory.create()` can return `IdGenerationFailure`. Repair:
     `orThrow(...)` in the seed: a fresh id that fails is a bug, not an outcome.
5. **Backend typecheck, run 2: 4 errors.** `app.boot()` returns failures
   instead of throwing (dot 0.7.0), so `booted.services` and `.dispose()` did
   not exist on the union. Repair: `orThrow(app.boot())` in `getBootedApp`, the
   process boundary. (A first try returned the seed failure from the feature's
   `boot`; it tripped `noImplicitReturns` and was replaced by `orThrow`.)
6. **Full `bun run typecheck`, `bun run test`, `bun run build`: all exit 0**
   on the first full run (11 tests).
7. **Regression no gate caught.** An unconfigured `@arki/log` 0.2.0 writes
   nothing below `warn` and buffers the rest, so the oRPC error log would have
   been silent. Repair: `log()` from `@arki/dot/log` is the app's first
   `.use(...)`; the X-ray rail maps the `log` plugin to `@arki/log`. Gates
   re-run: typecheck 0, test 0, build 0.
8. **Format:** prettier rewrote import order in `feature.ts` and this file.
9. **Lint (not part of this step):** `scripts/arki-deps.ts:169` fails
   `no-unnecessary-condition` on `result.stdout ?? ''`. The script predates
   this upgrade; the `??` guards a real runtime `null` (spawn failure) that the
   Node types hide. Left for the gate step.

## Release-candidate check

`bun release:arki demo-check --demo drop-studio --candidate
.release/candidates/foundation-0e70527` (newest candidate with `@arki/log`):
`prepare` ok, `install` failed (`DEMOCHK_E002`). Expected: that candidate
holds only the foundation wave (log, failure, contracts, ts, …). `@arki/dot`
0.7.0, `@arki/db` 0.4.0, `@arki/env` 0.1.0, `@arki/ui` 0.1.6, `@arki/theme`
0.2.2 and `@arki/design-systems` 0.1.3 are in no single candidate together
and not on npm yet, so install cannot resolve them. The result is recorded in
the candidate's `candidate.json` under `checks["demo:drop-studio"]`.

## Effort

About 40 tool calls, roughly 30 minutes of agent time, on a heavily loaded
machine. Six source files changed in substance; no `@arki` package had to be
patched.

## Journey work

J1 (brief to storefront) added `@arki/ai` in link mode (`version: null` in `arki.deps.json`), so
`bun run arki:npm` now refuses until it is published (lib-gaps #29). No existing code changed because of an
`@arki` package. Three `@arki/ai` gaps are worked around in new demo code: token usage and AI spans through
an AI SDK telemetry integration (#22), a provider probe (#23) and "local costs 0" (#24).
