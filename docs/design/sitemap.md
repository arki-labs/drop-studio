# Drop Studio — sitemap

Design system: **atelier** (`web/src/styles/atelier.css`, copied from the atelier system; the app owns it). One system for the whole app.
Phase markers say when a surface gets built; the design should be done for the full map so later phases do not restyle earlier ones.

## Global

- **Header** — brand mark "Drop Studio · Fathom Goods", nav (Shop, Studio, Framework), X-ray toggle with live dot and receipt count.
- **X-ray rail** (right, 420px, docked, collapsible) — receipts list; expanded receipt = waterfall + SQL; "Boot" section; Clear. Phase 1.
- **Blueprint overlay** (⌘.) — dims page, labels regions with their `@arki` package, click → source drawer. Phase 5.
- **Footer** — "Built on @arki" + package chips + GitHub link.

## Routes

| Route                   | Surface                             | Phase | Notes                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | ----------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                     | Landing                             | 1     | Headline + three entry paths (Shopper / Merchant / Developer) + "running on" chips. Screenshot hero.                                                                                                                                                                                                                   |
| `/shop`                 | Storefront grid                     | 1     | Category chips, product cards (tile, name, price, tagline).                                                                                                                                                                                                                                                            |
| `/shop/:slug`           | Product page                        | 1     | Tile, name, tagline, price, description, facts list. Phase 2 adds Add to cart + variant picker.                                                                                                                                                                                                                        |
| `/cart`                 | Cart                                | 2     | Line items, totals, "Pay with test card" with copy-test-card button.                                                                                                                                                                                                                                                   |
| `/checkout/return`      | Order confirmation                  | 2     | Order number, event timeline (order born event by event), link to Outbox email.                                                                                                                                                                                                                                        |
| `/outbox`               | Email outbox                        | 2     | Every email the demo "sent" to this visitor, rendered; source template on the side.                                                                                                                                                                                                                                    |
| `/studio`               | Merchant studio (J1, built)         | J1    | Brand brief textarea, "Suggest ideas" (2–3 server-side suggestions with "Add to brief"), "Generate collection" with a status line and Cancel, failure alert with "Try again", list of your collections. No provider → the provider setup state. Later: the launch pipeline (Brief → Products → Campaign → Storefront). |
| `/studio/:collectionId` | Draft collection editor (J1, built) | J1    | Title + draft/published badge, "drafted by provider · model", one card per product (name, price in EUR, tagline, description; category/material/colourway as an eyebrow), "Publish to the shop"; after publishing an "On the shelf." panel with "Open the shop".                                                       |
| `/studio/brief`         | Upload brief + supplier PDFs        | 3     | Dropzone, queued extraction progress (live from jobs).                                                                                                                                                                                                                                                                 |
| `/studio/products`      | Extracted products table            | 3     | Editable typed rows with citation chips linking to PDF page.                                                                                                                                                                                                                                                           |
| `/studio/assistant`     | Cited chat                          | 3     | Chat over catalog + policies; citations deep-link to products/PDF pages; credits meter.                                                                                                                                                                                                                                |
| `/studio/campaign`      | Campaign images                     | 4     | Image jobs land as they finish; approve/regenerate.                                                                                                                                                                                                                                                                    |
| `/studio/orders`        | Orders                              | 2     | List, detail with event history + "Replay".                                                                                                                                                                                                                                                                            |
| `/studio/inbox`         | Support inbox                       | 4     | Threads, AI draft grounded in order events.                                                                                                                                                                                                                                                                            |
| `/studio/plan`          | Plan + credits                      | 3     | Usage ledger, upgrade via Stripe test.                                                                                                                                                                                                                                                                                 |
| `/studio/jobs`          | Job board                           | 3     | Queues draining live; retry/fail controls (Failure lab, Phase 5).                                                                                                                                                                                                                                                      |
| `/framework`            | Framework page                      | 5     | Architecture map lit by live spans; package list with versions; link to each package README.                                                                                                                                                                                                                           |
| `/reset`                | Reset sandbox                       | 2     | One button, progress of world rebuild.                                                                                                                                                                                                                                                                                 |

## States to design

- Provider setup (J3, built): `/studio` when no model provider is ready. Says what is missing (Ollama not answering, model not installed, no OpenAI key), two numbered fixes, "Check again". Never a fake draft.
- Empty (fresh sandbox), loading (skeletons, never spinners on full pages), error (route error with "the X-ray has the span"), expired sandbox, AI budget exhausted (cached badge), dark mode.

## Claude Design prompt

Visuals for the studio screens go through Claude Design (founder policy). The built screens reuse the
existing atelier tokens and `@arki/ui` parts only; these prompts are for the design pass.

### `/studio` — Merchant studio

Design the merchant studio for Drop Studio, an atelier-system shop builder for a coastal maker brand
(Fathom Goods). One calm column, 4xl max width, serif headline "From a brief to a shelf". The hero is a
generous brand-brief textarea with a quiet provider chip ("ollama · gemma4:latest") on its label row.
Below it two actions: primary "Generate collection", secondary "Suggest ideas". Suggestions appear as 2–3
soft rows, each with a kind eyebrow (tagline / product) and an "Add to brief" ghost button. While a draft
is generating, show a status strip that says the model runs on this machine and can take a minute, with a
Cancel link; no full-page spinner. A failure is an inline alert with the reason and "Try again". At the
bottom, "Your collections": rows with title and a draft/published badge. The X-ray rail sits docked on the
right; leave it room.

### `/studio/:collectionId` — Draft collection editor

Design the draft editor: a back link to the studio, the collection title in serif with a draft/published
badge, and a line naming the provider and model that drafted it. Each product is an editable card: an
eyebrow with category · material · colourway, then name and price (EUR) side by side, tagline, and a
three-line description, with the formatted price at the bottom right. One primary "Publish to the shop"
button below the cards. After publishing, the cards give way to an "On the shelf." panel with "Open the
shop". Keep it editorial and quiet; the merchant is proofreading, not filling a form.

### Provider setup (state of `/studio`)

Design the "Set up a provider" state: a neutral alert (not an error red) that says what is missing in one
line, then two numbered paths, local (install Ollama, `ollama pull gemma4:latest`) and hosted
(`LLM_PROVIDER=openai OPENAI_API_KEY=…`, the key stays on the server), with code in small mono chips, and an
outline "Check again" button. Honest and calm: nothing on the page pretends a model answered.
