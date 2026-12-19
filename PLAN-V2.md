# EuroBonus Finder v2 on Void: plan

One Cloudflare Worker, built with [Void](https://void.cloud/guide/quickstart.md) and
Vite+, that serves the website at `eurobonus.pompa.se` and a versioned JSON API,
with Partners, Offers and Campaigns stored in D1. It replaces the GitHub Pages
site and the `eb-feed` worker. The repo becomes a monorepo with this app as its
first package. This plan covers the API and the website first. Names follow
[GLOSSARY.md](GLOSSARY.md).

Sources: Void docs (v1.18), Lingui, Vite+, Cloudflare and Apple docs, read
2026-12-19, an inventory of this repo, and three independent reviews of the
previous draft (scores in section 16). "Not documented" marks things the docs
do not cover; each is a short spike before the phase that needs it.

## 1. Decisions that need your answer

| # | Decision | Default in this plan |
|---|---|---|
| 1 | How the extension finds a Partner (section 7) | The user's Market data stays on the device. `resolve` exists in the API but the extension does not call it on page views. This differs from your suggestion; section 7 says why. |
| 2 | Cloudflare plan | Start on Workers Free and measure. Free allows 10 ms CPU per request; server-rendered React pages may need Workers Paid (5 USD a month). |
| 3 | Preferences as headers | Only standard headers (`Accept-Language`, `If-None-Match`). No custom `EB-*` header: it forces a CORS preflight, which doubles the requests. Market and other inputs go in the query. |
| 4 | Locale URL prefixes | Language codes: `/sv/`, `/nb/`, `/da/`, `/fi/`; English at `/`. `/no/` and `/dk/` redirect. |
| 5 | Long texts in nb, da, fi (privacy, disclaimer) | I draft them; they fall back to English until you approve them. |
| 6 | Lingui's setup page asks to install its agent skill (`npx skills add lingui/skills`) | I ask you before running it. |

## 2. Monorepo

Keep the iOS app in this repo, and leave the Xcode project where it is.

| | One repo (recommended) | Separate web repo |
|---|---|---|
| Extension | Its JS and the Swift app change together in one commit. | Needs a published package or a copy step between repos. |
| Names, glossary, issues, releases | One place. | Two places that drift. |
| Xcode Cloud, fastlane | Unchanged. Set the Xcode Cloud start condition to ignore `apps/**` and `packages/**`. | Unchanged. |
| Tooling | pnpm and Vite+ only see `apps/*` and `packages/*`. | Cleaner root, at the cost above. |
| When to split later | If the web side gets other contributors, or must be private. | – |

Moving the project to `apps/ios` is not planned: `fastlane/Snapfile`,
`ci_scripts` and the Xcode Cloud workflow all store its path, and nothing is
gained.

```
/                       package.json, pnpm-workspace.yaml, vite.config.ts
  apps/web/             the Void app (this plan)
  apps/extension/       later, only when a shared package needs a build
  packages/…            later: zod schemas and Domain matching shared by web and extension
  EuroBonus Finder/     the Xcode project, unchanged
  workers/eb-feed/      Feed v0, untouched, outside the workspace, deleted later
```

- Root `pnpm-workspace.yaml`: `packages: [apps/*, packages/*]`, plus the
  `catalog`, `overrides` and `allowBuilds` blocks copied from
  `workers/eb-feed/pnpm-workspace.yaml` (Vite+ 0.3.2 pins).
- Root `vite.config.ts`: `defaultPackage: './apps/web'`, and lint and format
  ignore patterns for `EuroBonus Finder/**`, `workers/**`, `docs/**`, `fastlane/**`.
- Root `.gitignore` gets `node_modules/`, `dist/`, `.wrangler/`, `.dev.vars`.
- Create the app with `vp create void` in `apps/` (mentioned in the Void docs,
  not documented). Fallback from the quickstart: `vp add -D void`, then
  `vpx void init --framework react --starter sqlite --deploy cloudflare`.
- The extension stays hand-written vanilla JS with no build. If it later gets a
  build, its output is committed into `EuroBonus Finder/Extension/Resources/`,
  because Xcode Cloud has no Node. CI checks the committed output is current.

## 3. App layout (`apps/web`)

```
routes/api/v1/offers.ts            GET /api/v1/offers
routes/api/v1/resolve.ts           GET /api/v1/resolve
routes/api/v1/partners/index.ts    GET /api/v1/partners
routes/api/v1/partners/[id].ts     GET /api/v1/partners/:id
routes/api/v1/status.ts            GET /api/v1/status
routes/api/v1/_middleware.ts       CORS, ETag, request log
pages/[locale]/…                   website pages (TSX + Lingui)
pages/layout.tsx
middleware/01.locale.ts            validates the Locale, loads its catalog
db/schema.ts, db/migrations/, db/seed.ts
workflows/campaigns.ts             the Campaigns workflow
workflows/_campaigns/              its step helpers (the _ prefix keeps them unregistered)
crons/campaigns.ts                 03:00 UTC, starts the workflow
src/partners/                      zod schemas, SAS client, pure diff logic
src/locales/{locale}/messages.po   Lingui catalogs
lingui.config.ts, void.config.ts, vite.config.ts, env.ts
```

## 4. Data model

Conventions:

- A table is the plural of its glossary term: `partners`, `offers`, `domains`,
  `campaigns`, `runs`.
- `snake_case` in the database, camelCase in TypeScript, through
  `database: { casing: 'snake_case' }` in `void.config.ts`.
- Foreign keys are `<term>_id`; booleans start with `is_`; timestamps are
  ISO-8601 UTC text ending in `_at`; dates end in `_on`.
- Enumerations are `text({ enum })` checked by zod at the write boundary, not
  SQL `CHECK` (a `CHECK` forces a table rebuild when a Market is added).
- Rows are Retired (`retired_at`), not deleted. Every API query filters
  `retired_at IS NULL` through one helper.
- No `last_seen_at` or `updated_at`: a nightly touch of every row would make
  "a second run changes nothing" false. `runs` says when data was last checked.

| Table | One row is | Columns | Key |
|---|---|---|---|
| `partners` | a Partner | `id` (SAS uuid, the same in every Market), `name`, `is_hidden`, `note`, `first_seen_at`, `retired_at` | `id` |
| `offers` | a Partner's Offer in one Market | `partner_id`, `market`, `name` (localised), `slug`, `kind` (`variable`/`fixed`), `points`, `currency`, `logo_url`, `category_id`, `retired_at` | (`partner_id`, `market`) |
| `domains` | a Domain in the Market whose SAS list carries it | `domain`, `market`, `partner_id`, `source` (`sas`/`manual`), `note`, `retired_at` | (`domain`, `market`); index on `partner_id` |
| `campaigns` | one Campaign period of an Offer | `id`, `partner_id`, `market`, `points`, `started_at`, `ends_on`, `ended_at` | `id`; unique (`partner_id`, `market`) where `ended_at` is null |
| `runs` | one Run | `id` (workflow instance id), `started_at`, `finished_at`, `status`, `summary` (JSON counts), `error` | `id` |

Rules the tables encode:

- **Manual domains** replace the `EXTRA_DOMAINS` table in code. The workflow
  writes only `source = 'sas'` rows. If SAS starts to list a Domain that exists
  as a manual row, the manual row stays and the Run logs a warning.
- **Hand edits survive.** The workflow never writes `is_hidden`, `note` or
  manual rows.
- **Resolving across Markets.** A Domain listed only in Denmark still resolves
  for a Swedish user when the Partner has a Swedish Offer (`outnorth.com`). The
  query takes the Domain's rows in any Market, prefers the row of the requested
  Market, and joins the Offer of the requested Market.
- **Campaign history** is kept; a single "current campaign" field could not.

New fields from SAS that the old feed dropped: `currency`, `logo`, `categoryId`.

## 5. Campaigns workflow

`workflows/campaigns.ts`, written new. It reads SAS's domain lists and shop
lists, works out Offers and Campaigns, and applies the difference to D1.

```ts
export default defineWorkflow({
  params: z.object({ markets: z.array(Market).default(MARKETS), dryRun: z.boolean().default(false) }),
  async run({ payload }, step) { … },
});
```

1. **fetch** (`fetch-se` … `fetch-fi`, one step per Market, with retries): each
   response is parsed with zod and the step returns only the fields we keep
   (about 100 KB per Market; step results are limited to 1 MiB). A changed
   upstream format throws `NonRetryableError`, so it fails once, clearly.
2. **plan** (one step): reads the current rows from D1 and runs the pure
   `diff(old, new)`: Partners added, changed, Retired; Offers changed; Domains
   added or Retired; Campaigns started, changed, ended.
3. **guard** (in the run body, not a step): stop if a Market is empty or more
   than half its Partners would be Retired.
4. **apply** (`apply-<table>-<n>` steps of at most 40 statements, in the order
   partners, offers, domains, campaigns, retirements; skipped when `dryRun`):
   every statement is an upsert, so a retried step is safe. A normal night
   writes a handful of rows.
5. **record**: write the `runs` row; revalidate the website's partners page.
6. Any failure writes a `failed` Run in a last step.

The cron file starts it with a date-based id (`campaigns-2026-12-19`), so a
double fire starts one instance. The first fill of an empty database goes
through `db/seed.ts`, which reuses the same `diff`.

Not documented: whether `db.batch()` counts as one query against the Free
plan's 50 per invocation. The chunk size above stays inside the limit either way.

## 6. API

**Versioning.** The major version is the first path segment after `/api`:
`/api/v1/…`, files under `routes/api/v1/`. No minor versions; the whole API
shares one number. This matches Google's API guidelines; it is also the only
form Cloudflare's free rate limiting rule can match on.

- Stays in `v1`: new endpoints, new optional inputs, new response fields, new
  enum values. Clients ignore unknown fields and treat unknown enum values as
  "other".
- Needs `v2`: a field removed or renamed, a type or meaning changed, a field
  made nullable, a new required input, a changed default.
- When `v2` ships, `routes/api/v1/_middleware.ts` adds `Deprecation`
  (RFC 9745) and `Sunset` (RFC 8594) to every `v1` response; after the sunset
  date `v1` answers 410. Nothing is built for this now.
- The old `eb-feed` worker is Feed v0, on its own host, frozen.

| Request | Returns | Used by |
|---|---|---|
| `GET /api/v1/offers?market=se` | Everything the extension needs for one Market: Domains → Partner, each Partner's Offer and open Campaigns, and which Domains belong to Cross-market partners. | extension, app |
| `GET /api/v1/resolve?domain=outnorth.com&market=se` | The matches for one Domain, requested Market first, then other Markets. Always 200; `matches` is empty for an unknown Domain. | website, app, extension on a user tap |
| `GET /api/v1/partners?market=se&campaign=open` | Partner records, filterable. | website, app |
| `GET /api/v1/partners/[id]` | One Partner with Offers, Domains, Campaigns. | website, app |
| `GET /api/v1/status` | The latest Run: status and counts, no error text. | us |

Shapes (top-level objects, never bare arrays, so fields can be added):

```jsonc
// GET /api/v1/offers?market=se
{ "market": "se", "updatedAt": "2026-12-19T03:00:12Z",
  "domains":   { "outnorth.com": "01896307-…" },
  "partners":  { "01896307-…": { "name": "Outnorth", "kind": "variable", "points": 15, "currency": "SEK",
                                  "url": "https://…", "campaigns": [{ "points": 30, "endsOn": "2026-12-31" }] } },
  "elsewhere": { "3.dk": ["dk"] } }

// GET /api/v1/resolve?domain=outnorth.com&market=se
{ "domain": "outnorth.com", "market": "se",
  "matches": [{ "partner": { "id": "01896307-…", "name": "Outnorth" }, "market": "se",
                "offer": { … }, "campaigns": [ … ] }] }
```

Input is validated with zod, as in the Void guides. Errors use Void's own
shape, `{ "error": "…" }` plus `issues` on a 400:

```ts
export const GET = defineHandler.withValidator({
  query: z.object({ market: Market }),
})(async (c, { query }) => offersFor(query.market));
```

**Caching.** The earlier draft was wrong here: Void never caches `/api`, and a
Worker runs before Cloudflare's cache, so every API request is a Worker
request whatever we cache. So:

- The cache that matters is on the device. `offers` answers with an `ETag`
  (Hono's `etag()` middleware) and `Cache-Control: public, max-age=3600`.
- No server-side cache, no KV copy. One request is a few indexed D1 reads; the
  Free plan allows 5 million rows read a day.
- The website's partners page is a Void page, which Void does cache
  (`export const revalidate` in its `.server.ts`).

**CORS.** `Access-Control-Allow-Origin: *` on `/api/*`, GET only, no custom
request headers, `credentials: 'omit'`.

## 7. How the extension finds a Partner

You asked whether to resolve each visit through the API. The review compared
four ways:

| | A. Today | B. API on every page | C. Hybrid: Domain list on device, API on a Partner page | **D. Market data on device, lean (recommended)** |
|---|---|---|---|---|
| Server learns | Nothing | Every site visited | Visits to Partner sites | Nothing |
| App Store label | Data Not Collected | Browsing History | Browsing History unless nothing at all is retained | Data Not Collected |
| Requests per user per day | up to 24 | one per page view | list + one per Partner visit | at most 4, mostly empty 304s |
| Read on every page | 341 KB | – | 13 KB | 7–13 KB |
| The pill depends on | storage | network + background script | network + background script | storage only |
| More Campaigns, more Markets | bigger file | yes | yes | added fields in a 20 KB gzipped file |

Why D and not C or B:

- **The data is small.** Sweden is 20 KB gzipped with every Offer. Today's cost
  is the storage layout (one 341 KB key read on every page), not the approach.
- **iOS Safari unloads the background script** and sometimes fails to wake it.
  Today the pill does not depend on it; under B or C it would.
- **Google badges, the popup and the SAS page** need Offers without a page
  visit. Five Partners in a result page would be five calls.
- **Privacy.** Sending the Partner sites a user opens, with their IP address,
  is browsing history under Apple's definitions and personal data under GDPR.
  Using those calls for targeting would need consent.

What you still get: the server decides what is in `offers`, so several
Campaigns, other Markets and a "show Partners in other Markets" setting are
added fields, not a new client. `resolve` is there for the website, the app,
and anything the user taps.

Move to C later only if data must be fresher than hours, the payload passes
about 1 MB, or you want per-user targeting with consent.

## 8. Abuse and rate limits

The API is public and read-only. Nothing can be stolen; the risk is using up
the Free plan's 100,000 requests a day, which would also take the website
down. An extension cannot hold a secret, so we do not pretend to authenticate it.

| Layer | What it does |
|---|---|
| One Cloudflare rate limiting rule (dashboard, no code): path starts with `/api/`, per IP, 10-second window | Stops a flood from one address before the Worker runs. These are the Free plan's fixed limits. |
| Client behaviour (section 9) | At most 4 requests a day per user, so 100,000 a day covers about 25,000 daily users. |
| zod validation | Bad Markets and malformed Domains get a 400 before any database read. |
| `resolve` checks the Domain against the known set first | A guessed Domain costs no database read. |
| Logs | Daily request count, with an alert at 70,000. |

Not used, and why: the Workers Rate Limiting binding (a limited request has
already been counted against the quota, and without a user id the only key is
the IP, which Cloudflare advises against), and `cpu_ms` limits (Free is already
10 ms). A patient attacker with several addresses can still exhaust the Free
quota; the fix then is Workers Paid, not more code.

## 9. Keeping Safari fast

The extension stays vanilla JS and CSS. Rules for phase 6:

1. `run_at: document_idle`, top frame only.
2. First action: one storage read of the Market's Domain list (7–13 KB) and a
   match of the page's host. On no match the script ends: no message, no DOM
   change, no observer, no timer, no network.
3. On a match, wait for the `load` event and for the tab to be visible, then
   read the Offers and show the pill. (`requestIdleCallback` is not in released
   Safari.)
4. A page never fetches and never waits for the background script.
5. Refresh is lazy: a page that sees data older than 6 hours sends one
   fire-and-forget message; the background script does one conditional GET
   with a 10-second timeout.
6. A 429 or 5xx pauses refreshes for 15 minutes, doubling up to 6 hours. No
   retry within a page view.
7. Stored data is used for up to 14 days offline.
8. A Campaign past its end date is hidden on the device, whatever is stored.

Today, by comparison, every page sends a message to the background script,
reads the whole 341 KB feed, loops over all 985 Domains, and fetches from the
page when the copy is over an hour old.

Test: on a non-Partner page the extension makes 0 requests and sends 0
messages; on a Partner page the pill appears with the network off.

## 10. Website and localisation

Lingui, set up by following <https://lingui.dev/setup.md>:

- Packages: `@lingui/core`, `@lingui/react`, `@lingui/cli`, `@lingui/vite-plugin`
  with `lingui({ macroTransform: true })`.
- `lingui.config.ts`: `sourceLocale: 'en'`, `locales: ['en', 'sv', 'nb', 'da', 'fi']`,
  PO catalogs in `src/locales/{locale}/messages`, falling back to `en`.
- Locales are language codes (`nb`, `da`), not Market codes (`no`, `dk`).
- Pages are TSX with `<Trans>`, one file per page for all five languages.
- The Locale comes from the first URL segment only. `middleware/01.locale.ts`
  validates it (anything else is a 404), loads the compiled catalog and passes
  `{ locale, messages }` as shared props; `pages/layout.tsx` builds a Lingui
  instance from them and wraps the page. Props are needed because the layout
  also renders in the browser.
- English URLs without a prefix are served by `routing.rewrites`, one entry per
  page, as in Void's i18n example. No redirect on `Accept-Language`: it would
  break caching and indexing. A language switcher links the versions.

| Page | English | Others |
|---|---|---|
| Landing | `/` | `/sv/`, `/nb/`, `/da/`, `/fi/` |
| Privacy | `/privacy/` | `/sv/privacy/`, … |
| Test page | `/test-extension/` | `/sv/test-extension/`, … |
| Disclaimer | `/disclaimer/` | `/sv/disclaimer/`, … |
| Partners (new) | `/partners/` | `/sv/partners/`, … |

The Test page keeps its contract with the extension: host
`eurobonus.pompa.se`, `main .hero`, `<html lang>`, and `test-extension.js`.

Privacy text: under option D only the paragraph that says "static file, no
application server, no database" changes, and the App Store label stays "Data
Not Collected".

Not documented, so phase 1 starts with a spike: the Lingui macro plugin next to
Void's plugins, `.po` imports in the Worker bundle, and `routing.rewrites`
together with `routing.trailingSlash`.

## 11. Observability

`void/log`, one JSON line per event, read in Cloudflare Workers Logs:

```ts
const log = logger.child({ component: 'workflow.campaigns', runId });
log.info('market.fetched', { market, shops, domains });
log.warn('guard.stopped', { market, wouldRetire, total });
```

| Where | Events |
|---|---|
| Workflow | `run.started`, `market.fetched`, `plan.built` (with counts), `guard.stopped`, `domain.manual_shadowed`, `run.finished`, `run.failed` |
| API | `api.request` with route, Market, status, duration |
| Upstream | `upstream.invalid` with the zod issues |

Cloudflare's own invocation logs record the full URL and the client IP for up
to 7 days. Turn them off (`observability.logs.invocation_logs = false`) so the
policy's "no record" stays true. The old `eb-feed` worker has them enabled
today; that is a follow-up outside this plan.

## 12. Other improvements worth including

| Improvement | Why | When |
|---|---|---|
| Campaign history and a "new and ending soon" list | Falls out of the `campaigns` table. | phase 4 |
| Public partners page per Market | Makes the site useful on its own; shows the cross-market reach. | phase 4 |
| Partner logos and categories | SAS provides them; the old feed dropped them. | phase 2 |
| Failure alert when a Run fails or the guard stops it | Today a failure is only a log line. | phase 2 |
| Dry run of the workflow | Test against live SAS data without writing. | phase 2 |
| Security headers and CSP | Void has a guide; cheap. | phase 4 |
| Rename `FEED_HOST` to `API_HOST` in the Xcode config | Matches the glossary. | phase 6 |
| Extension `_locales` generated from Lingui catalogs | One translation source. | later |
| CI: `vp check` and deploy on merge | Replaces the Pages workflow. | phase 5 |
| Tests | Deferred until you decide how tests are written and run. | – |

## 13. Deploy and cutover

1. `void deploy --platform cloudflare`: builds, creates D1, applies migrations.
2. Seed, then start the workflow once; compare counts with today's feed (727 Partners).
3. Move `eurobonus.pompa.se`: remove it from GitHub Pages, confirm the
   `github.io` DNS record is gone, `void domain add eurobonus.pompa.se`.
4. Delete `.github/workflows/pages.yml`, `scripts/build-site.mjs`, `docs/`.
5. Keep the old `eb-feed` worker until no released build reads it.

## 14. Order of work

| Phase | Result | Verified by |
|---|---|---|
| 1 | Monorepo root, `apps/web` scaffold, the Lingui spike: one page rendered on the server in two Locales | dev server; `vp check`; CPU time of a page render |
| 2 | Schema, migration, seed, Campaigns workflow with logging | local run fills D1; a second run writes nothing |
| 3 | API v1 routes, validation, ETag, CORS | requests against the local server |
| 4 | All website pages in five Locales, partners page | every URL in section 10 renders; Test page handshake |
| 5 | Deploy, rate limiting rule, domain move, CI | section 13 |
| 6 | Extension and app on API v1 by the rules in section 9; retire `workers/eb-feed` | separate change |

## 15. Risks

- **10 ms CPU on Workers Free.** A server-rendered React page or zod-parsing a
  shop list may exceed it. Measured in phases 1 and 2; the answer may be
  Workers Paid.
- **Not documented in Void**: `vp create void`, Lingui with Void's rendering,
  ETag on API routes, `db.batch()` counting. Each has a spike or a fallback above.
- **No Worker previews**: the first real test is the workers.dev deploy.
- **Translations**: three new languages of legal text need a human check.
- **Hostname move**: the site is briefly down during the switch.

## 16. Review of the previous draft

Three reviewers scored the draft from 1 to 10. Their findings are applied above.

| Area | Score | Main finding, now fixed |
|---|---|---|
| Versioning | 8 | Right choice; the rules for "breaking" were too narrow. |
| Monorepo | 8 | Right choice; the root files and the Xcode Cloud limits were missing. |
| Endpoint design | 6 | `resolve` returned one Partner and a 404; now a list, always 200. |
| Naming and glossary | 6 | Tables and events did not follow the glossary. |
| Lingui with Void | 6 | Locale must travel as props; no `Accept-Language` redirect. |
| Data model | 5 | Nightly timestamps, redundant columns, missing SAS fields. |
| Hybrid lookup | 5 | Put the pill behind the least reliable part of iOS Safari. |
| Workflow | 4 | Unbounded batch sizes; reads outside steps; wrong use of `revalidate`. |
| Privacy | 4 | Default Cloudflare logs would keep URL and IP. |
| Safari specifics | 4 | Relied on `requestIdleCallback`, which Safari does not ship. |
| Rate limiting | 4 | The Worker-side limiter protects nothing on the Free plan. |
| Caching | 2 | Void never caches `/api`; server-side caching removed. |
