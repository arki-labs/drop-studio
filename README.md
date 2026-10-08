# Drop Studio

The flagship demo for the [`@arki/*`](https://www.npmjs.com/org/arki) framework.

A small brand uploads its brand book and supplier spec sheets. Drop Studio turns them into a
collection, a campaign, and a live storefront. Visitors can run the launch as the merchant or
buy from the shop as a customer. And at every click, the **X-ray** rail shows what the framework
did underneath: the DOT plugins that handled it, the SQL, the jobs, the emails, the AI cost.

The repo is also a test bench. Every `@arki` package it uses is consumed the way a real user
would consume it. When a package is not flexible enough for this app, the package gets fixed,
not the app.

## Layout

```
backend/   DOT composition, features, oRPC router, the X-ray span pipeline
web/       TanStack Start app: storefront, studio, X-ray rail
docs/      concept, phase plans, running list of @arki gaps found while building
scripts/   repo tooling (arki-deps switch)
```

## Run it

```bash
bun install
bun dev            # http://localhost:3400
```

No services are needed: the backend boots an embedded PGlite database under `web/.local/db` and
seeds the catalog on first start. Delete that folder to reset. In production set `PGLITE_DATA_DIR`
to an absolute path outside the build output.

After changing a table in `backend/src/features/*/schema.ts`:

```bash
cd backend && bun run db:generate
```

This writes the SQL to `backend/drizzle/` and bundles it into `src/db-migrations.generated.ts`,
which the app applies at boot (so the production bundle needs no folder on disk). Commit both.

## `@arki` dependency modes

| Mode   | Command               | What it does                                                                                                                                                                     |
| ------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm    | `bun run arki:npm`    | Installs the published versions pinned in `arki.deps.json`. The only mode allowed at a phase gate and in production.                                                             |
| link   | `bun run arki:link`   | `bun link`s each `@arki/*` package from the enclosing arki monorepo (`../../packages`) and shares React/OTel singletons with it. Used while a lib is being changed for this app. |
| status | `bun run arki:status` | Prints the current specifier per workspace.                                                                                                                                      |

Both switching modes run `bun install` themselves.

Packages with `"version": null` in `arki.deps.json` are not published yet. `arki:npm` refuses to
run until they are.

## Quality gates

```bash
bun run typecheck && bun run lint && bun run test && bun run format
```

All four must pass before a commit. The source is part of the demo (the X-ray rail links to it),
so it is held to the same bar as the framework.
