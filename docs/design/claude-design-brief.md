# Claude Design brief — Drop Studio

Paste this into Claude Design once `/design-login` works. Deliver screens as code against the
atelier tokens; the engineering shell in `web/src` is the integration target.

---

## What this is

**Drop Studio** is the public demo of the `@arki` TypeScript framework. It is a real product: a
launch studio and storefront for a small coastal maker brand, **Fathom Goods** (ceramics,
textiles, enamelware, leather, paper). A visitor can be the **merchant** (upload a brief and
supplier PDFs, get an AI-built collection, approve a launch) or the **shopper** (browse, buy with a
Stripe test card). The twist that makes it a framework demo: a docked **X-ray rail** shows, for
every click, what the framework did underneath: the DOT plugins involved, the SQL, the queued jobs,
the emails, the AI cost. Developers evaluate the framework by _using the product and reading the
rail side by side_.

Audience for the design: developers and technical founders. They should think "this is a serious
product" first and "I can see the machinery" second.

## Design system

**atelier** (the app's own `web/src/styles/atelier.css`): warm, editorial, trust-heavy. Serif headlines
(`font-serif`), humanist sans body, mono for code and numbers. Radius 12px. Warm layered shadows.
Primary is a saturated amber accent. Use the tokens (`bg-background`, `text-foreground`,
`bg-card`, `border-border`, `text-muted-foreground`, `bg-primary`, `text-primary`,
`bg-destructive`) — never raw hex. Light and dark both required.

Do not use Instrument Sans/Serif anywhere.

## Two moods, one system

- **Product surfaces** (storefront, product page, studio pages): editorial, generous whitespace,
  large serif headlines, product tiles with soft gradients until real imagery exists.
- **X-ray surfaces** (rail, waterfall, blueprint overlay, job board, framework page): dense,
  monospaced, precise, calm. Think a well-made instrument panel inside a warm room. Same tokens,
  tighter spacing, 11–12px mono.

The two must sit next to each other on every screen without fighting.

## Screens to design (priority order)

1. **Shop grid with the X-ray rail open** (`/shop`). The signature screenshot. Rail on the right,
   420px, showing 4–6 receipts; one expanded with a waterfall and an SQL event opened. Product grid
   on the left with category chips.
2. **Landing** (`/`). Headline "A brand brief becomes a shoppable launch. Watch the framework do
   it." Three entry cards: Shopper / Merchant / Developer. A "running on" strip of package chips.
   Must work as a video opening frame.
3. **Product page** (`/shop/:slug`) with rail open, receipt for this navigation expanded.
4. **X-ray rail component** in detail: header (live dot, "live"/"reconnecting", Clear, Close),
   receipt row (status dot, route, duration, package chips, span/query counts, time), expanded
   waterfall (depth-indented span rows, bars on a hairline grid, package chip per row, SQL event
   rows that expand to the statement). Boot section at the bottom. Empty state.
5. **Studio home** (`/studio`): launch pipeline Brief → Products → Campaign → Storefront with
   states (empty, running, done, failed). Credits meter in the header.
6. **Extracted products table** with citation chips, and **cited chat** with a citation card.
7. **Order confirmation** with the event timeline, and **Outbox** with a rendered email beside its
   template source.
8. **Blueprint overlay** (⌘.): dimmed page, labels anchored to regions ("rendered by @arki/ui
   Card", "data from @arki/db repo products", "guarded by @arki/auth"), one label clicked
   opening a source drawer with a read-only code view.
9. **Failure lab** controls on the job board and the **Framework page** architecture map.

## Package chip

A recurring atom: `arki/db@0.1.8`. Arki packages are tinted primary; third-party chips neutral.
Hover shows the full name and version. Used in receipts, waterfall rows, blueprint labels, the
landing strip.

## Constraints

- Phone width must work for product surfaces; the rail becomes a bottom sheet under `lg`.
- No full-page spinners; skeletons.
- Every interactive element needs a visible focus ring using `ring-ring`.
- Deliver multiple variations for screens 1 and 2 (at least three directions each) before
  converging.

## Existing code to integrate with

- `web/src/components/app-shell.tsx` — header + grid with the rail column.
- `web/src/components/xray/xray-rail.tsx`, `waterfall.tsx` — current rail, to be replaced by the
  designed version; keep the data contract (`XrayTrace`, `XraySpan`).
- `web/src/components/product-card.tsx` — tile and card.
- `web/src/routes/index.tsx`, `routes/shop/index.tsx`, `routes/shop/$slug.tsx`.
