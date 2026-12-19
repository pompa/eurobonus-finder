# EuroBonus Finder v2 on Void: plan

One Cloudflare Worker, built with [Void](https://void.cloud/guide/quickstart.md) and
Vite+, that serves the website at `eurobonus.pompa.se` and a JSON API, with
partners and campaigns stored in D1. It replaces the GitHub Pages site and the
`eb-feed` worker. The repo becomes a monorepo with this app as its first
package. This plan covers the API and the website first.

Sources: Void docs (v1.18), Lingui docs, Vite+ docs and Cloudflare docs, read
2026-12-19, plus an inventory of this repo. "Not documented" marks things the
docs do not cover and that we verify by a small spike first.

## 1. Decisions that need your answer

| # | Decision | Default in this plan |
|---|---|---|
| 1 | Cloudflare plan | Workers Free. A cron file starts the workflow nightly. |
| 2 | Locale URL prefixes | Language codes: `/sv/`, `/nb/`, `/da/`, `/fi/`; English at `/`. `/no/` and `/dk/` redirect. |
| 3 | Who translates long texts (privacy, disclaimer) | I draft nb, da, fi; they stay marked unreviewed and fall back to English until you approve them. |
| 4 | Lingui's setup page asks to install its agent skill (`npx skills add lingui/skills`) | I ask you before running it. |
| 5 | Table design | Normalised: partners with child tables for offers, domains and campaigns (section 4). This changes the earlier "one row with JSON columns". |

## 2. Monorepo

```
/                       pnpm workspace + Vite+ root (package.json, pnpm-workspace.yaml, vite.config.ts)
  apps/web/             the Void app (this plan)
  apps/extension/       later: the web extension, vanilla JS and CSS; its build output is copied into the Xcode project
  packages/partners/    later: zod schemas and domain matching shared by web and extension
  EuroBonus Finder/     the Xcode project, unchanged
```

- Create with `vp create vite:monorepo` in the existing repo. Vite+ documents
  `--directory . --keep-existing` for the application template only, so if the
  monorepo template refuses, write the three root files by hand.
- Create the app inside `apps/` with `vp create void` (mentioned in the Void
  docs, not documented). Fallback, as the quickstart says: `vp add -D void`,
  then `vpx void init --framework react --starter sqlite --deploy cloudflare`.
- Run tasks with `vp run --filter ./apps/web <task>`; `defaultPackage: './apps/web'`
  in the root config makes plain `vp dev` work.
- `workers/eb-feed` stays untouched until v2 is live, then is deleted.

## 3. App layout (`apps/web`)

```
routes/api/feed.ts                 GET /api/feed
routes/api/partners/index.ts       GET /api/partners
routes/api/partners/[id].ts        GET /api/partners/:id
pages/[locale]/…                   website pages (TSX + Lingui)
pages/layout.tsx
middleware/01.locale.ts            picks the locale, rewrites / → /en/
middleware/02.rate-limit.ts        /api/* only
db/schema.ts, db/migrations/, db/seed.ts
workflows/reconcile-partners.ts    the nightly reconciliation
workflows/_steps/                  step helpers (the _ prefix keeps them unregistered)
crons/reconcile-partners.ts        03:00 UTC, starts the workflow
src/partners/                      zod schemas, SAS client, pure reconciliation logic
src/locales/{locale}/messages.po   Lingui catalogs
lingui.config.ts, void.config.ts, vite.config.ts, env.ts
```

## 4. Data model

Conventions: plural `snake_case` tables and `snake_case` columns
(`database: { casing: 'snake_case' }`, so TypeScript stays camelCase); `id`
primary keys; foreign keys named `<table_singular>_id`; booleans start with
`is_`; timestamps are ISO-8601 UTC text ending in `_at`, dates end in `_on`;
enumerations are text with a `CHECK`; rows are retired, not deleted.

| Table | One row is | Columns |
|---|---|---|
| `partners` | a partner | `id` (SAS uuid), `name`, `is_hidden`, `note`, `first_seen_at`, `last_seen_at`, `retired_at`, `created_at`, `updated_at` |
| `partner_offers` | a partner in one market | `partner_id`, `market`, `name`, `slug`, `url`, `commission_type` (`variable`/`fixed`), `points`, `last_seen_at`, `retired_at`; primary key (`partner_id`, `market`) |
| `partner_domains` | a domain that leads to a partner in one market | `id`, `partner_id`, `market`, `domain_key`, `source` (`sas`/`manual`), `is_enabled`, `note`, `created_at`; unique (`domain_key`, `market`) |
| `campaigns` | one campaign period | `id`, `partner_id`, `market`, `points`, `started_at`, `ends_on`, `ended_at`; one open campaign per (`partner_id`, `market`) |
| `reconcile_runs` | one nightly run | `id`, `started_at`, `finished_at`, `status`, `partners_added`, `partners_changed`, `partners_retired`, `campaigns_started`, `campaigns_ended`, `error` |

Why not one row with JSON columns:

- A partner has up to four offers and several domains, and campaigns come and
  go. As rows they can be edited one at a time in the D1 console, constrained,
  and joined; as JSON every edit rewrites a blob by hand.
- `source = 'manual'` replaces the `EXTRA_DOMAINS` table in code. Reconciliation
  only writes `source = 'sas'` rows and never touches `is_hidden`, `note` or
  manual rows.
- `campaigns` keeps history, which a single "current campaign" field cannot.
  That is what later features (new campaigns, ending soon) read.

The partner is still the main record; the other tables hang off it.

## 5. Reconciliation workflow

`workflows/reconcile-partners.ts`, written new. It compares what SAS lists now
with what D1 holds and applies the difference.

```ts
export default defineWorkflow({
  params: z.object({ markets: z.array(Market).default(MARKETS), dryRun: z.boolean().default(false) }),
  async run({ payload }, step) { … },
});
```

1. **fetch** (one step per market): domain list and shop list from SAS. Each
   response is parsed with a zod schema, so a changed upstream format fails the
   step with a clear error instead of writing bad data. A step returns only the
   fields we keep (step results are limited to 1 MiB).
2. **plan**: pure function, old state + new state → changes: partners added,
   changed, retired; offers changed; domains added or removed; campaigns
   started, changed, ended.
3. **guard**: stop if a market is empty or more than half its partners would be
   retired.
4. **apply**: `db.batch()` per chunk (one transaction each), unless `dryRun`.
5. **record**: write the `reconcile_runs` row and call
   `revalidate({ paths: ['/api/feed', '/api/partners', …] })`.

Not documented in Void: a job that fetches external data and writes D1. The
steps follow Void's workflow and database examples.

## 6. API

| Request | Returns | Used by |
|---|---|---|
| `GET /api/feed?market=se` | Compact list for one market: domains → partner, with the offer and open campaign. Cross-market partners are flagged. | extension |
| `GET /api/partners?market=se&campaign=true` | Partner records, filterable. | website, app |
| `GET /api/partners/[id]` | One partner with offers, domains, campaigns. | website, app |

Input and preferences, all validated with zod as in the Void guides:

```ts
export const GET = defineHandler.withValidator({
  query: z.object({ market: Market, schema: z.literal('3').default('3') }),
})(async (c, { query }) => feedFor(query.market));
```

| Preference | Where | Why there |
|---|---|---|
| `market`, `schema` | query input | They change the response, and Void's cache keys on the URL, not on headers. |
| `EB-Client` (e.g. `extension/2026.12.0`) | header | Logging and rate-limit key only. |
| `Accept-Language` | header | Website locale choice only. |
| `If-None-Match` | header | Lets the server answer 304 with no body. |

So headers carry preferences that do not change a cached response; anything
that does goes in the query. A header-only variant would defeat caching.

- **Caching**: `export const revalidate` on the routes plus
  `routing.revalidateQueryAllowlist: ['market', 'schema', 'campaign']`. Void
  says this applies to HTTP routes; not verified on a direct Cloudflare deploy.
  Fallback: store the built response in KV after each run.
- **ETag**: not documented for API routes; Hono's `etag` middleware is the
  candidate.
- **Privacy**: no endpoint takes a visited domain. Matching stays on the device.

## 7. Abuse and rate limits

The API is public and read-only, so nothing can be stolen; the risk is cost and
noise. A browser extension cannot hold a secret, so we do not pretend to
authenticate it.

| Layer | What it does |
|---|---|
| Cached responses | Almost every request is answered from cache with no database read. |
| Cloudflare rate limiting rule on `/api/*` | Blocks a flood before the Worker runs. One rule is free on the zone. |
| Workers Rate Limiting binding (`cloudflare.ratelimits` in `void.config.ts`, as in Void's type-safety guide) | Per-client limit inside the Worker, keyed on IP and route; answers 429 with `Retry-After`. Approximate and per location. |
| zod validation | Unknown markets, extra parameters and other methods get a 400 or 405 at once. |
| `worker.limits.cpu_ms` | Caps what one bad request can cost. |
| Logs | Each 429 and 400 is logged with `EB-Client`, so we can see who misbehaves. |

CORS is not a defence: it only limits browsers. The Free plan's 100,000
requests a day is itself a ceiling; the extension must keep working from its
stored copy when the API is down or limited.

## 8. Keeping Safari fast

The extension stays vanilla JS and CSS. The API is shaped so it can do very
little work per page:

- **No network from pages.** Only the background script fetches, at most every
  few hours, with `If-None-Match`; most answers are an empty 304.
- **One market, compact payload.** `/api/feed?market=se` carries only what the
  pill and popup show. Cloudflare compresses it.
- **No big parse per page.** Today every page load reads and parses the whole
  feed from storage. In v2 the background script stores one small entry per
  domain; a page reads only the two to four keys its own host could match.
- **Nothing on non-partner pages**: no DOM changes, no observers, no timers.
- **Stale is fine.** If a refresh fails, the stored copy keeps being used.

The extension change itself is phase 6; phases 1 to 5 only make sure the API
supports it.

## 9. Website and localisation

Lingui, set up by following <https://lingui.dev/setup.md>:

- Packages: `@lingui/core`, `@lingui/react`, `@lingui/cli`, `@lingui/vite-plugin`
  with `lingui({ macroTransform: true })` after the Void plugins.
- `lingui.config.ts`: `sourceLocale: 'en'`, `locales: ['en', 'sv', 'nb', 'da', 'fi']`,
  PO catalogs in `src/locales/{locale}/messages`, `fallbackLocales` to `en`.
- Locales are language codes (`nb`, `da`), not market codes (`no`, `dk`); this
  matches the extension's `_locales` folders.
- Pages are TSX with `<Trans>`, one file per page for all five languages, not
  markdown per language. Lingui documents nothing for markdown.
- One Lingui instance per request (`setupI18n`), never the global one, because
  the Worker serves many locales at once. Wiring this into Void's server
  rendering is not documented: it is the first spike in phase 1.
- `middleware/01.locale.ts` rewrites `/privacy/` to `/en/privacy/`, following
  Void's locale rewrite example. `Accept-Language` only decides the redirect
  from `/` on a first visit.

URLs stay as today (`routing.trailingSlash: true`), with three more languages:

| Page | English | Others |
|---|---|---|
| Landing | `/` | `/sv/`, `/nb/`, `/da/`, `/fi/` |
| Privacy | `/privacy/` | `/sv/privacy/`, … |
| Test page | `/test-extension/` | `/sv/test-extension/`, … |
| Disclaimer | `/disclaimer/` | `/sv/disclaimer/`, … |
| Partners (new) | `/partners/` | `/sv/partners/`, … |

The test page keeps its contract with the extension: host
`eurobonus.pompa.se`, `main .hero`, `<html lang>`, and `test-extension.js`.
`PRIVACY` must be rewritten: it says there is no server and no database.

## 10. Observability

`void/log` everywhere, one JSON line per event, read in Cloudflare Workers Logs:

```ts
const log = logger.child({ component: 'reconcile', runId });
log.info('market.fetched', { market, shops, domains });
log.warn('guard.stopped', { market, wouldRetire, total });
```

| Where | Events |
|---|---|
| Workflow | `reconcile.started`, `market.fetched`, `plan.built` (with counts), `guard.stopped`, `reconcile.finished`, `reconcile.failed` |
| API middleware | `api.request` with route, market, schema, client, status, duration; `api.limited` |
| Upstream | `upstream.invalid` with the zod issues |

No IP addresses and no visited sites in logs.

## 11. Other improvements worth including

| Improvement | Why | When |
|---|---|---|
| Campaign history and a "new and ending soon" list | Falls out of the `campaigns` table; good content for the site and app. | phase 4 |
| Public partners page per market | Makes the site useful on its own and shows the cross-market reach. | phase 4 |
| Reconcile run page or JSON (`/api/status`) | See at a glance that last night's run worked. | phase 3 |
| Failure alert (email or push) when a run fails or the guard stops it | Today a failure is only a log line. | phase 2 |
| Dry-run parameter on the workflow | Test a change against live SAS data without writing. | phase 2 |
| Security headers and CSP on the site | Void has a guide; cheap to add. | phase 4 |
| Shared `packages/partners` (schemas, matching) | One definition of a domain match for server and extension. | phase 6 |
| Extension `_locales` generated from Lingui catalogs | One translation source. | later |
| CI: `vp check` and deploy on merge (`void init --github`) | Replaces the Pages workflow. | phase 5 |
| Tests (`createTestApp`, `createTestEnv`) | Deferred until you decide how tests are written and run. | – |

## 12. Deploy and cutover

1. `void deploy --platform cloudflare`: builds, creates D1, applies migrations.
2. Start the workflow once; compare counts with today's feed (727 partners).
3. Move `eurobonus.pompa.se`: remove it from GitHub Pages, delete the
   `github.io` DNS record, `void domain add eurobonus.pompa.se`.
4. Delete `.github/workflows/pages.yml`, `scripts/build-site.mjs`, `docs/`.
5. Keep the old `eb-feed` worker until no released build reads it.

## 13. Order of work

| Phase | Result | Verified by |
|---|---|---|
| 1 | Monorepo root, `apps/web` scaffold, Lingui with one translated page rendered on the server in two locales | dev server; `vp check` |
| 2 | Schema, migration, reconciliation workflow with logging | local run fills D1; a second run changes nothing |
| 3 | API routes, validation, caching, ETag, rate limit | requests against the local server |
| 4 | All website pages in five locales, partners page | every URL in section 9 renders; test page handshake |
| 5 | Deploy, domain move, CI | section 12 |
| 6 | Extension and app on the new API; `apps/extension`; retire `workers/eb-feed` | separate change |

## 14. Risks

- **Undocumented in Void**: `vp create void`, Lingui with Void's server
  rendering, ETag and shared caching for API routes. Each is a short spike at
  the start of its phase, with a fallback named above.
- **No Worker previews**: the first real test is the workers.dev deploy.
- **Translations**: three new languages for legal text need a human check.
- **Free plan**: 50 D1 queries per invocation and 100,000 requests a day; the
  design above stays inside both, but a paid plan removes the worry.
- **Hostname move**: the site is briefly down during the switch.
