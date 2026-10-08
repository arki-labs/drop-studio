# Drop Studio — sitemap

Design system: **atelier** (`@arki/design-systems/atelier`). One system for the whole app.
Phase markers say when a surface gets built; the design should be done for the full map so later phases do not restyle earlier ones.

## Global

- **Header** — brand mark "Drop Studio · Fathom Goods", nav (Shop, Studio, Framework), X-ray toggle with live dot and receipt count.
- **X-ray rail** (right, 420px, docked, collapsible) — receipts list; expanded receipt = waterfall + SQL; "Boot" section; Clear. Phase 1.
- **Blueprint overlay** (⌘.) — dims page, labels regions with their `@arki` package, click → source drawer. Phase 5.
- **Footer** — "Built on @arki" + package chips + GitHub link.

## Routes

| Route               | Surface                      | Phase | Notes                                                                                                |
| ------------------- | ---------------------------- | ----- | ---------------------------------------------------------------------------------------------------- |
| `/`                 | Landing                      | 1     | Headline + three entry paths (Shopper / Merchant / Developer) + "running on" chips. Screenshot hero. |
| `/shop`             | Storefront grid              | 1     | Category chips, product cards (tile, name, price, tagline).                                          |
| `/shop/:slug`       | Product page                 | 1     | Tile, name, tagline, price, description, facts list. Phase 2 adds Add to cart + variant picker.      |
| `/cart`             | Cart                         | 2     | Line items, totals, "Pay with test card" with copy-test-card button.                                 |
| `/checkout/return`  | Order confirmation           | 2     | Order number, event timeline (order born event by event), link to Outbox email.                      |
| `/outbox`           | Email outbox                 | 2     | Every email the demo "sent" to this visitor, rendered; source template on the side.                  |
| `/studio`           | Merchant home                | 3     | Launch pipeline: Brief → Products → Campaign → Storefront, each with status.                         |
| `/studio/brief`     | Upload brief + supplier PDFs | 3     | Dropzone, queued extraction progress (live from jobs).                                               |
| `/studio/products`  | Extracted products table     | 3     | Editable typed rows with citation chips linking to PDF page.                                         |
| `/studio/assistant` | Cited chat                   | 3     | Chat over catalog + policies; citations deep-link to products/PDF pages; credits meter.              |
| `/studio/campaign`  | Campaign images              | 4     | Image jobs land as they finish; approve/regenerate.                                                  |
| `/studio/orders`    | Orders                       | 2     | List, detail with event history + "Replay".                                                          |
| `/studio/inbox`     | Support inbox                | 4     | Threads, AI draft grounded in order events.                                                          |
| `/studio/plan`      | Plan + credits               | 3     | Usage ledger, upgrade via Stripe test.                                                               |
| `/studio/jobs`      | Job board                    | 3     | Queues draining live; retry/fail controls (Failure lab, Phase 5).                                    |
| `/framework`        | Framework page               | 5     | Architecture map lit by live spans; package list with versions; link to each package README.         |
| `/reset`            | Reset sandbox                | 2     | One button, progress of world rebuild.                                                               |

## States to design

- Empty (fresh sandbox), loading (skeletons, never spinners on full pages), error (route error with "the X-ray has the span"), expired sandbox, AI budget exhausted (cached badge), dark mode.
