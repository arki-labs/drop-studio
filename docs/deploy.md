# Deploy on Coolify

Status: **blocked**. A deploy must install `@arki/*` from npm (`bun run arki:npm`), and `@arki/ai` is not
published yet (lib-gaps #29). Until it is, the demo runs in link mode on a laptop only. The recipe below is
what to use once `arki:npm` succeeds.

## Build pack

Use the Nixpacks build pack and set its install, build and start commands in Coolify to the ones below.
There is no Dockerfile yet: the demo's house image (`apps/arki/start/Dockerfile` in the monorepo) builds
from the monorepo with `turbo prune`, which a standalone repo does not have.

| Step    | Command                                                          |
| ------- | ---------------------------------------------------------------- |
| Install | `bun run arki:npm` (installs the exact pins, then `bun install`) |
| Build   | `bun run build` (writes `web/.output`)                           |
| Start   | `cd web && node .output/server/index.mjs`                        |

`web/.output/server/node_modules` holds PGlite's wasm files (Nitro traces them), so the output folder is
self-contained.

## Environment

| Variable          | Value                                                                               |
| ----------------- | ----------------------------------------------------------------------------------- |
| `NODE_ENV`        | `production`                                                                        |
| `PORT`            | `3000` (Coolify's default exposed port)                                             |
| `PGLITE_DATA_DIR` | an absolute path on a persistent volume, for example `/data/db`                     |
| `LLM_PROVIDER`    | `openai` on a server without a GPU; `ollama` only with an Ollama service next to it |
| `LLM_MODEL`       | optional; `gpt-4o-mini` is the default for `openai`                                 |
| `OPENAI_API_KEY`  | secret, server only                                                                 |
| `OLLAMA_BASE_URL` | the Ollama service URL when `LLM_PROVIDER=ollama`                                   |
| `SELF_ORIGIN`     | only if the server cannot reach itself on `http://127.0.0.1:$PORT`                  |

## Volume and reset

Mount a volume at the `PGLITE_DATA_DIR` parent. To reset the public demo, stop the app, delete that folder
and start it again: boot migrates and seeds the catalog. One process per folder (PGlite).

## Health

`GET /shop` returns 200 once the app has booted. There is no `/api/health` route yet.
