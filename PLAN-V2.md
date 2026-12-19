# EuroBonus Finder v2 on Void: plan

One Cloudflare Worker, built with [Void](https://void.cloud/guide/quickstart.md) and
Vite+, that serves the website at `eurobonus.pompa.se` and a JSON API, with
partners and campaigns stored in D1. It replaces the GitHub Pages site and the
`eb-feed` worker. The repo becomes a monorepo with this app as its first
package. This plan covers the API and the website first. Names follow
[GLOSSARY.md](GLOSSARY.md).

Sources: Void docs (v1.18), Lingui docs, Vite+ docs and Cloudflare docs, read
2026-12-19, plus an inventory of this repo. "Not documented" marks things the
docs do not cover and that we verify by a small spike first.

## 1. Decisions that need your answer

| # | Decision | Default in this plan |
|---|---|---|
| 1 | How the extension finds a Partner (section 7) | Hybrid: a small list of Domains on the device, and one API call only when the page is on that list. |
| 2 | Cloudflare plan | Workers Free. A cron file starts the workflow nightly. |
| 3 | Locale URL prefixes | Language codes: `/sv/`, `/nb/`, `/da/`, `/fi/`; English at `/`. `/no/` and `/dk/` redirect. |
| 4 | Who translates long texts (privacy, disclaimer) | I draft nb, da, fi; they fall back to English until you approve them. |
| 5 | Lingui's setup page asks to install its agent skill (`npx skills add lingui/skills`) | I ask you before running it. |
| 6 | One repo or two (section 2) | One repo. |

## 2. Monorepo

Keep the iOS app in this repo. Do not split.

| | One repo (recommended) | Separate web repo |
|---|---|---|
| Extension | Its JS is built by Vite+ and bundled by Xcode; both sides change together in one commit. | Needs a published package or a copy step between repos. |
| Names, glossary, issues, releases | One place. | Two places that drift. |
| Xcode Cloud, fastlane | Unchanged: they only read their own folders. | Unchanged. |
| Tooling | pnpm and Vite+ ignore Swift folders; nothing to configure. | Cleaner root, at the cost above. |
| When to split later | If the web side gets other contributors, or must be private while the app is public. | – |

```
/                       pnpm workspace + Vite+ root (package.json, pnpm-workspace.yaml, vite.config.ts)
  apps/web/             the Void app (this plan)
  apps/extension/       later: the web extension, vanilla JS and CSS; its build output is copied into the Xcode project
  packages/partners/    later: zod schemas and Domain matching shared by web and extension
  EuroBonus Finder/     the Xcode project, unchanged (moving it to apps/ios is optional and not planned)
  fastlane/, scripts/   unchanged
```

- `pnpm-workspace.yaml` lists only `apps/*` and `packages/*`, so the Xcode
  project is outside the workspace.
- Create with `vp create vite:monorepo` in the existing repo. Vite+ documents
  `--directory . --keep-existing` for the application template only, so if the
  monorepo template refuses, write the three root files by hand.
- Create the app inside `apps/` with `vp create void` (mentioned in the Void
  docs, not documented). Fallback, as the quickstart says: `vp add -D void`,
  then `vpx void init --framework react --starter sqlite --deploy cloudflare`.
- Run tasks with `vp run --filter ./apps/web <task>`; `defaultPackage: './apps/web'`
  in the root config makes plain `vp dev` work.
- `workers/eb-feed` stays untouched and deployed (Feed v0), then is deleted
  when no released build reads it.

## 3. App layout (`apps/web`)

```
routes/api/v1/domains.ts           GET /api/v1/domains
routes/api/v1/resolve.ts           GET /api/v1/resolve
routes/api/v1/partners/index.ts    GET /api/v1/partners
routes/api/v1/partners/[id].ts     GET /api/v1/partners/:id
routes/api/v1/status.ts            GET /api/v1/status
pages/[locale]/…                   website pages (TSX + Lingui)
pages/layout.tsx
middleware/01.locale.ts            picks the Locale, rewrites / → /en/
middleware/02.rate-limit.ts        /api/* only
db/schema.ts, db/migrations/, db/seed.ts
workflows/campaigns.ts             the Campaigns workflow
workflows/_campaigns/              its step helpers (the _ prefix keeps them unregistered)
crons/campaigns.ts                 03:00 UTC, starts the workflow
src/partners/                      zod schemas, SAS client, pure logic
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
| `partner_domains` | a Domain that leads to a Partner in one Market | `id`, `partner_id`, `market`, `domain`, `source` (`sas`/`manual`), `is_enabled`, `note`, `created_at`, `retired_at`; unique (`domain`, `market`) |
| `campaigns` | one campaign period | `id`, `partner_id`, `market`, `points`, `started_at`, `ends_on`, `ended_at`; one open campaign per (`partner_id`, `market`) |
| `workflow_runs` | one Run of the Campaigns workflow | `id`, `started_at`, `finished_at`, `status`, `partners_added`, `partners_changed`, `partners_retired`, `campaigns_started`, `campaigns_ended`, `error` |

Why not one row with JSON columns:

- A partner has up to four offers and several domains, and campaigns come and
  go. As rows they can be edited one at a time in the D1 console, constrained,
  and joined; as JSON every edit rewrites a blob by hand.
- `source = 'manual'` (a Manual domain) replaces the `EXTRA_DOMAINS` table in
  code. The workflow only writes `source = 'sas'` rows and never touches
  `is_hidden`, `note` or manual rows.
- `campaigns` keeps history, which a single "current campaign" field cannot.
  That is what later features (new campaigns, ending soon) read.

The partner is still the main record; the other tables hang off it.

## 5. Campaigns workflow

`workflows/campaigns.ts`, written new. It reads what SAS lists now, compares it
with what D1 holds, and applies the difference.

```ts
export default defineWorkflow({
  params: z.object({ markets: z.array(Market).default(MARKETS), dryRun: z.boolean().default(false) }),
  async run({ payload }, step) { … },
});
```

1. **fetch** (one step per Market): domain list and shop list from SAS. Each
   response is parsed with a zod schema, so a changed upstream format fails the
   step with a clear error instead of writing bad data. A step returns only the
   fields we keep (step results are limited to 1 MiB).
2. **plan**: pure function, old state + new state → changes: Partners added,
   changed, Retired; Offers changed; Domains added or Retired; Campaigns
   started, changed, ended.
3. **guard**: stop if a Market is empty or more than half its Partners would be
   Retired.
4. **apply**: `db.batch()` per chunk (one transaction each), unless `dryRun`.
5. **record**: write the `workflow_runs` row and call `revalidate()` for the
   cached API paths.

Not documented in Void: a job that fetches external data and writes D1. The
steps follow Void's workflow and database examples.

## 6. API

The version is in the route: `/api/v1/…`, as files under `routes/api/v1/`.

- A new number only for a breaking change (a field removed or renamed, a
  meaning changed). Adding fields or endpoints stays in `v1`; clients must
  ignore fields they do not know.
- When `v2` exists, `v1` keeps working and answers with `Deprecation` and
  `Sunset` headers until its end date.
- The old `eb-feed` worker is Feed v0, on its own host, frozen.

| Request | Returns | Used by |
|---|---|---|
| `GET /api/v1/domains?market=se` | The Domains that lead to a Partner, nothing else. `markets=all` adds Cross-market partners' Domains. | extension (stored on the device) |
| `GET /api/v1/resolve?domain=outnorth.com&market=se` | The Partner for that Domain: Offer, open Campaign, and its Offers in other Markets. 404 if none. | extension (only on a listed Domain) |
| `GET /api/v1/partners?market=se&campaign=open` | Partner records, filterable. | website, app |
| `GET /api/v1/partners/[id]` | One Partner with Offers, Domains, Campaigns. | website, app |
| `GET /api/v1/status` | The last Run. | us |

Because the server resolves, it can later return more without a new client:
several Campaigns, other Markets, a user setting to show Cross-market partners.

Input and preferences, all validated with zod as in the Void guides:

```ts
export const GET = defineHandler.withValidator({
  query: z.object({ domain: Domain, market: Market }),
})(async (c, { query }) => resolve(query.domain, query.market));
```

| Preference | Where | Why there |
|---|---|---|
| `market`, `markets`, `domain`, filters | query input | They change the response, and Void's cache keys on the URL, not on headers. |
| `EB-Client` (e.g. `extension/2026.12.0`) | header | Logging and rate-limit key only. |
| `Accept-Language` | header | Website Locale choice only. |
| `If-None-Match` | header | Lets the server answer 304 with no body. |

So headers carry preferences that do not change a cached response; anything
that does goes in the query. A header-only variant would defeat caching.

- **Caching**: `export const revalidate` on the routes plus
  `routing.revalidateQueryAllowlist`. Void says this applies to HTTP routes; not
  verified on a direct Cloudflare deploy. Fallback: store built responses in KV
  after each Run.
- **ETag**: not documented for API routes; Hono's `etag` middleware is the
  candidate.

## 7. How the extension finds a Partner

Three ways, compared:

| | A. Whole feed on the device (today) | B. Ask the API on every page | C. Hybrid (recommended) |
|---|---|---|---|
| What the server learns | Nothing | Every site the user visits | Only visits to Partner sites |
| Requests | One a day per user | One per page view: about 500 users use up the Free plan's 100,000 a day | A few per user per day; most answered from Cloudflare's cache |
| Privacy policy and App Store label | No browsing data | "Browsing history" collected | Says we see which Partner sites are visited, with no user id |
| Data on the device | Large, parsed on every page | None | A small list of Domains |
| Server can add targeting, more Campaigns, more Markets | Only by shipping more data | Yes | Yes |
| Works offline or when the API is down | Yes | No | The pill needs the API; a stored last answer per Domain covers repeats |

Hybrid in practice:

1. The background script keeps the list from `/api/v1/domains` (refreshed at
   most every few hours, usually a 304).
2. On a page, the content script checks its own host against that list. On no
   match it does nothing more.
3. On a match it asks the background script to resolve. The background script
   answers from its stored copy if it is recent, otherwise calls
   `/api/v1/resolve` once, however many tabs ask.
4. The pill appears when the answer arrives. It is not urgent.

Not competing with the page: the content script waits for
`requestIdleCallback` before it does anything, the fetch runs in the background
script with low priority, there is one request per Domain at a time, and
nothing is retried in a loop.

Option B is not recommended: it sends a user's whole browsing history to our
server, and it does not fit the Free plan.

## 8. Abuse and rate limits

The API is public and read-only, so nothing can be stolen; the risk is cost and
noise. A browser extension cannot hold a secret, so we do not pretend to
authenticate it.

| Layer | What it does |
|---|---|
| Cached responses | `domains` and `resolve` are cached by URL, so most requests never read the database. |
| Cloudflare rate limiting rule on `/api/*` | Blocks a flood before the Worker runs. One rule is free on the zone. |
| Workers Rate Limiting binding (`cloudflare.ratelimits` in `void.config.ts`, as in Void's type-safety guide) | Per-client limit inside the Worker, keyed on IP and route; answers 429 with `Retry-After`. Approximate and per location. |
| zod validation | Unknown Markets, malformed Domains, extra parameters and other methods get a 400 or 405 at once. |
| `resolve` answers 404 from cache too | Guessing random Domains costs us one cached miss each, not a database read each. |
| `worker.limits.cpu_ms` | Caps what one bad request can cost. |
| Logs | Each 429 and 400 is logged with `EB-Client`, so we can see who misbehaves. |

CORS is not a defence: it only limits browsers. The Free plan's 100,000
requests a day is itself a ceiling; the extension keeps its stored answers when
the API is down or limited.

## 9. Keeping Safari fast

The extension stays vanilla JS and CSS.

- **No network from pages.** Only the background script fetches.
- **No big parse per page.** Today every page load reads and parses the whole
  feed from storage. In v2 a page reads only the few stored keys its own host
  could match.
- **Nothing on non-Partner pages**: no DOM changes, no observers, no timers.
- **Lazy on Partner pages**: resolve after the page is idle; show the pill when
  the answer is there.
- **Stale is fine.** A stored answer is used while a fresh one is fetched.

The extension change itself is phase 6; phases 1 to 5 only make sure the API
supports it.

## 10. Website and localisation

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

## 11. Observability

`void/log` everywhere, one JSON line per event, read in Cloudflare Workers Logs:

```ts
const log = logger.child({ component: 'campaigns', runId });
log.info('market.fetched', { market, shops, domains });
log.warn('guard.stopped', { market, wouldRetire, total });
```

| Where | Events |
|---|---|
| Workflow | `campaigns.started`, `market.fetched`, `plan.built` (with counts), `guard.stopped`, `campaigns.finished`, `campaigns.failed` |
| API middleware | `api.request` with route, market, schema, client, status, duration; `api.limited` |
| Upstream | `upstream.invalid` with the zod issues |

No IP addresses and no visited sites in logs.

## 12. Other improvements worth including

| Improvement | Why | When |
|---|---|---|
| Campaign history and a "new and ending soon" list | Falls out of the `campaigns` table; good content for the site and app. | phase 4 |
| Public partners page per market | Makes the site useful on its own and shows the cross-market reach. | phase 4 |
| Run status as JSON (`/api/v1/status`) | See at a glance that last night's run worked. | phase 3 |
| Failure alert (email or push) when a run fails or the guard stops it | Today a failure is only a log line. | phase 2 |
| Dry-run parameter on the workflow | Test a change against live SAS data without writing. | phase 2 |
| Security headers and CSP on the site | Void has a guide; cheap to add. | phase 4 |
| Shared `packages/partners` (schemas, matching) | One definition of a domain match for server and extension. | phase 6 |
| Extension `_locales` generated from Lingui catalogs | One translation source. | later |
| CI: `vp check` and deploy on merge (`void init --github`) | Replaces the Pages workflow. | phase 5 |
| Tests (`createTestApp`, `createTestEnv`) | Deferred until you decide how tests are written and run. | – |

## 13. Deploy and cutover

1. `void deploy --platform cloudflare`: builds, creates D1, applies migrations.
2. Start the workflow once; compare counts with today's feed (727 partners).
3. Move `eurobonus.pompa.se`: remove it from GitHub Pages, delete the
   `github.io` DNS record, `void domain add eurobonus.pompa.se`.
4. Delete `.github/workflows/pages.yml`, `scripts/build-site.mjs`, `docs/`.
5. Keep the old `eb-feed` worker until no released build reads it.

## 14. Order of work

| Phase | Result | Verified by |
|---|---|---|
| 1 | Monorepo root, `apps/web` scaffold, Lingui with one translated page rendered on the server in two locales | dev server; `vp check` |
| 2 | Schema, migration, Campaigns workflow with logging | local run fills D1; a second run changes nothing |
| 3 | API routes, validation, caching, ETag, rate limit | requests against the local server |
| 4 | All website pages in five locales, partners page | every URL in section 10 renders; test page handshake |
| 5 | Deploy, domain move, CI | section 13 |
| 6 | Extension and app on the new API; `apps/extension`; retire `workers/eb-feed` | separate change |

## 15. Risks

- **Undocumented in Void**: `vp create void`, Lingui with Void's server
  rendering, ETag and shared caching for API routes. Each is a short spike at
  the start of its phase, with a fallback named above.
- **No Worker previews**: the first real test is the workers.dev deploy.
- **Translations**: three new languages for legal text need a human check.
- **Free plan**: 50 D1 queries per invocation and 100,000 requests a day; the
  design above stays inside both, but a paid plan removes the worry.
- **Hostname move**: the site is briefly down during the switch.
