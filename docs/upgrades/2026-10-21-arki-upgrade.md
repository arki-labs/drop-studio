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

| Package | Pinned in `arki.deps.json` | Workspace now |
|---|---|---|
| @arki/assert | 0.0.3 | removed from the monorepo |
| @arki/contracts | 0.0.4 | 0.2.0 |
| @arki/db | 0.1.9 | 0.4.0 |
| @arki/dot | 0.4.1 | 0.7.0 |
| @arki/env | 0.0.8 | 0.1.0 |
| @arki/feature | 0.0.2 | removed; API moved into `@arki/dot` |
| @arki/log | 0.0.3 | 0.2.0 |
| @arki/ts | 0.0.3 | 0.0.4 |
| @arki/design-systems | 0.1.1 | 0.1.3 |
| @arki/icons | 0.1.1 | 0.1.2 (path `icons`, was `ui/icons`) |
| @arki/react-hooks | 0.1.1 | 0.1.2 (path `react-hooks`, was `react/hooks`) |
| @arki/theme | 0.2.1 | 0.2.2 |
| @arki/ui | 0.1.4 | 0.1.6 (path `ui`, was `ui/base`) |

## Effort log

Each failed check and its repair, in order.
