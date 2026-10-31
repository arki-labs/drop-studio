# Drop Studio

The flagship demo for the [`@arki/*`](https://www.npmjs.com/org/arki) framework.

A small brand uploads its brand book and supplier spec sheets. Drop Studio turns them into a
collection, a campaign, and a live storefront. Visitors can run the launch as the merchant or
buy from the shop as a customer. And at every click, the **X-ray** rail shows what the framework
did underneath: the DOT plugins that handled it, the SQL, the jobs, the emails, the AI cost.

The repo is also a test bench. Every `@arki` package it uses is consumed the way a real user
would consume it. When a package is not flexible enough for this app, the package gets fixed,
not the app.

## Showcase

Drop Studio is a small shop that launches itself. A merchant writes a few lines about their brand, a model
on their own laptop drafts a collection, they fix a name or a price, and one click puts it in a working
storefront. Beside every click, the X-ray rail shows what really happened: the oRPC call, the SQL, the
publish transaction, and each AI call with its provider, model, tokens and cost (zero, when the model is
local). Every part of it is a published `@arki` package used the way you would use it.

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
ollama pull gemma4   # the default model; skip if you use OpenAI
bun dev              # http://localhost:3400
```

Services:

| Service                      | Needed for                     | Notes                                                                                                   |
| ---------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| none                         | shop, X-ray                    | The backend boots an embedded PGlite database under `web/.local/db` and seeds the catalog.              |
| [Ollama](https://ollama.com) | studio (AI)                    | Default provider. `LLM_MODEL` picks the model (default `gemma4:latest`); `OLLAMA_BASE_URL` its address. |
| OpenAI                       | studio (AI), instead of Ollama | `LLM_PROVIDER=openai OPENAI_API_KEY=… bun dev`. The key stays on the server.                            |

With no provider the studio shows a "set up a provider" screen; it never invents a draft.

### Sign in

The shop is public. The studio needs an account, because it calls a paid model and publishes to the shop.
Sign-in is email and password through `@arki/auth`; no mail service is needed.

To create the first account, run `bun dev`, open <http://localhost:3400/studio>, choose **Create an
account** and pick a password of 8 or more characters. There is no email check, so the account works at
once. Each merchant sees and publishes only their own collections. A password-reset mail is not sent; it is
logged (`DEBUG=arki:mail`).

| Variable           | Default                 | What it does                                                                                                                                      |
| ------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_URL`          | `http://localhost:3400` | The address you open the app at. Sign-in accepts requests from this origin only, so open `localhost`, not `127.0.0.1`.                            |
| `AUTH_SECRET`      | none (dev only)         | Signs the session cookies. Production refuses to boot without 32+ characters (`openssl rand -base64 32`).                                         |
| `CLIENT_IP_HEADER` | none                    | The header your proxy writes the client address to. Production refuses to boot without it. Unset locally: every caller shares one sign-up budget. |

Limits, all **in memory, per process**: a restart clears them, and a second process would get its own full
budget. That fits this demo, which runs as one process (PGlite allows one per data folder).

| Limit                         | Budget per hour              | Refusal                                                      |
| ----------------------------- | ---------------------------- | ------------------------------------------------------------ |
| Sign-up, per client address   | 5 accounts                   | 429 with `Retry-After`                                       |
| Model calls, per account      | 5 `generate`, 15 `suggest`   | `ai.call_limit_reached` (429); the studio says when to retry |
| Model calls, the whole studio | 30 `generate`, 100 `suggest` | `ai.studio_busy` (503): "the studio is busy, try again in N" |

One address's 5 accounts times the per-account budget stay below the studio-wide cap, so one address alone
cannot spend it (`backend/src/ai/call-limit.test.ts` checks this).

`bun run reset` puts the demo back to its seed (stop `bun dev` first). In production set
`PGLITE_DATA_DIR` to an absolute path outside the build output; see [docs/deploy.md](docs/deploy.md).

Journeys, with their failure cases and captures: [docs/journeys.md](docs/journeys.md). Lessons that read
the source: [docs/lessons/](docs/lessons/).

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
bun run typecheck && bun run lint && bun run test && bun run test:docs && bun run format && bun run build
bun run e2e                  # Playwright: J1–J3 on the built app (fake model at the provider boundary)
E2E_LIVE_LLM=1 bun run e2e   # adds J1 on the real local model
```

All must pass before a commit. J2 fails in link mode for now: the linked `@arki/ai` no longer fires the
demo's telemetry hook (lib-gaps #33). The source is part of the demo (the X-ray rail links to it, the lessons
quote it), so it is held to the same bar as the framework.
