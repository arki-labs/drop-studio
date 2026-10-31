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

| Variable           | Value                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `NODE_ENV`         | `production`                                                                             |
| `PORT`             | `3000` (Coolify's default exposed port)                                                  |
| `PGLITE_DATA_DIR`  | an absolute path on a persistent volume, for example `/data/db`                          |
| `LLM_PROVIDER`     | `openai` on a server without a GPU; `ollama` only with an Ollama service next to it      |
| `LLM_MODEL`        | optional; `gpt-4o-mini` is the default for `openai`                                      |
| `OPENAI_API_KEY`   | secret, server only                                                                      |
| `OLLAMA_BASE_URL`  | the Ollama service URL when `LLM_PROVIDER=ollama`                                        |
| `SELF_ORIGIN`      | only if the server cannot reach itself on `http://127.0.0.1:$PORT`                       |
| `APP_URL`          | the public URL, for example `https://drop.example.com`; sign-in accepts this origin only |
| `AUTH_SECRET`      | secret, 32+ random characters (`openssl rand -base64 32`); boot refuses a shorter one    |
| `CLIENT_IP_HEADER` | `x-real-ip` behind Coolify's Traefik; `cf-connecting-ip` if Cloudflare is in front       |

`CLIENT_IP_HEADER` is required in production: boot refuses to start without it. The sign-up and sign-in
limits count per client address, and the app reads that address only from this header. Coolify's proxy
(Traefik) overwrites `X-Real-Ip` with the address it received the request from, so a client cannot forge
it. With Cloudflare (or a Cloudflare Tunnel) in front, Traefik only sees Cloudflare's address: use
`cf-connecting-ip`, and make sure the app is reachable only through Cloudflare.

## Accounts and limits

The studio needs an account; the shop does not. Open `$APP_URL/studio` and choose **Create an account**
for the first one. Sign-up is open and has **no email check**, because the demo has no mail service.

That is fine on a laptop and is a risk on a public deploy: anyone can open accounts, and each gets a model
budget. Three limits bound the cost, all in memory and per process (a restart clears them; run one
process):

- 5 sign-ups per client address per hour;
- per account: 5 `generate` and 15 `suggest` calls per hour;
- for the whole studio: 30 `generate` and 100 `suggest` calls per hour.

The studio-wide cap trades availability for a bounded model bill, on purpose. Someone with many accounts
(from many addresses) can spend it, and then every merchant sees "the studio is busy" until the hour ends.
That is a denial of service, never a bigger bill. **A public deploy should turn on email verification**
(`verifyEmail` in `backend/src/auth/definition.ts`, with a real `@arki/mail` transport in
`backend/src/auth/unit.ts`) **or gate sign-up** (an invite list), so the cap is rarely hit. Set
`OPENAI_API_KEY` on a key with its own spending limit as a last line of defence.

## Volume and reset

Mount a volume at the `PGLITE_DATA_DIR` parent. Accounts and sessions live in the same database. To reset the public demo, stop the app, delete that folder
and start it again: boot migrates and seeds the catalog. One process per folder (PGlite).

## Health

`GET /shop` returns 200 once the app has booted. There is no `/api/health` route yet.
