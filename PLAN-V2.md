# EuroBonus Finder v2 on Void: plan

One Cloudflare Worker, built with [Void](https://void.cloud/guide/quickstart.md) and
Vite+, that serves the website at `eurobonus.pompa.se` and a versioned JSON API,
with Campaigns stored in D1. It replaces the GitHub Pages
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
| 1 | What "Campaign" means | One row per Partner and Market: the points now, plus the Bonus (higher points until an end date). It is the only table. This follows how you use the word. |
| 2 | Where matching happens (section 7) | On the device. The extension fetches its Market's Campaigns every 6 hours at most and matches locally; no page visit reaches our server. |
| 3 | Write endpoints (the C, U, D of CRUD) | Not in the first version. The table is rebuilt from SAS each night, so there is nothing to edit by hand. |
| 4 | Cloudflare plan | Start on Workers Free and measure. Free allows 10 ms CPU per request; server-rendered pages may need Workers Paid (5 USD a month). |
| 5 | Locale URL prefixes | Language codes: `/sv/`, `/nb/`, `/da/`, `/fi/`; English at `/`. `/no/` and `/dk/` redirect. |
| 6 | Long texts in nb, da, fi (privacy, disclaimer) | I draft them; they fall back to English until you approve them. |
| 7 | Lingui's setup page asks to install its agent skill (`npx skills add lingui/skills`) | I ask you before running it. |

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
  apps/extension/       later, only if the extension gets a build
  packages/utils/       shared helpers: matching, formatters. Plain JS, no build, used by web and extension (section 7)
  EuroBonus Finder/     the Xcode project, unchanged
  (workers/eb-feed/ is deleted. The deployed worker keeps serving Feed v0; its code is in the history of `main`.)
```

- Root `pnpm-workspace.yaml`: `packages: [apps/*, packages/*]`, plus the
  `catalog`, `overrides` and `allowBuilds` blocks.
- Root `vite.config.ts`: `defaultPackage: './apps/web'`, and lint and format
  ignore patterns for `EuroBonus Finder/**`, `fastlane/**`.
- Root `.gitignore` gets `node_modules/`, `dist/`, `.wrangler/`, `.dev.vars`.
- Create the app with `vp create void` in `apps/` (mentioned in the Void docs,
  not documented). Fallback from the quickstart: `vp add -D void`, then
  `vpx void init --framework react --starter sqlite --deploy cloudflare`.
- The extension stays hand-written vanilla JS with no build. If it later gets a
  build, its output is committed into `EuroBonus Finder/Extension/Resources/`,
  because Xcode Cloud has no Node. CI checks the committed output is current.

## 3. App layout (`apps/web`)

Only the folders Void's Project Structure page names, used the way its guides do:

```
routes/api/v1/campaigns.ts         GET /api/v1/campaigns
routes/api/v1/_middleware.ts       cors, etag, cache (Hono built-ins)
pages/[locale]/…                   website pages; each has a .server.ts loader
pages/layout.tsx
middleware/01.locale.ts            validates the Locale, loads its catalog
db/schema.ts                       the Drizzle table, the Market enum, and the zod schemas derived from them
db/migrations/
workflows/campaigns.ts             the Campaigns workflow
workflows/_campaigns/              its helpers: SAS client, upstream zod schemas, diff
crons/campaigns.ts                 03:00 UTC, starts the workflow
public/                            icons, test-extension.js
src/locales/{locale}/messages.po   Lingui catalogs
lingui.config.ts, void.config.ts, vite.config.ts, env.ts
```

- **zod schemas** live next to the table in `db/schema.ts`, derived with
  `createSelectSchema` from `void/drizzle-zod`, as in Void's database guide.
  Routes import them from `@schema`.
- **Typed fetch client**: pages call the API with `fetch` from `void/client`,
  which infers the response type from the handler. The extension is vanilla JS
  and uses the browser's `fetch`.
- **Handlers** are `defineHandler.withValidator({ query })`, return plain
  objects, and query with `db` from `void/db`. No service layer.

## 4. Data model

One table. A row is a Campaign: one Partner in one Market.

```ts
// db/schema.ts
import { primaryKey, sqliteTable, text, integer } from 'void/schema-d1';
import { createSelectSchema } from 'void/drizzle-zod';
import { z } from 'zod';

export const Market = z.enum(['se', 'no', 'dk', 'fi']);
export type Market = z.infer<typeof Market>;

export const Domain = z.object({
  domain: z.string(),                    // host: 'outnorth.com', 'shop.samsung.com'
  path: z.string().startsWith('/').optional(),   // '/dk', '/play'
});
export type Domain = z.infer<typeof Domain>;

export const campaigns = sqliteTable('campaigns', {
  partnerId: text().notNull(),                       // SAS shop id, the same in every Market
  market: text({ enum: Market.options }).notNull(),
  name: text().notNull(),
  url: text().notNull(),                             // the Partner's page on SAS Online Shopping
  kind: text({ enum: ['variable', 'fixed'] }).notNull(),
  basePoints: integer().notNull(),
  bonusPoints: integer(),                            // points while a Bonus runs; replaces basePoints, is not added to it
  bonusEndsOn: text(),                               // 'YYYY-MM-DD'
  domains: text({ mode: 'json' }).$type<Domain[]>().notNull(),
}, (t) => [primaryKey({ columns: [t.partnerId, t.market] })]);

// Now: `export type Campaign = typeof campaigns.$inferSelect;`. The zod schemas
// for the Upstream data are in `workflows/_campaigns/upstream.ts`.
export const campaignSchema = createSelectSchema(campaigns, {
  domains: z.array(Domain),
  bonusEndsOn: z.iso.date().nullable(),
});
```

**Domains: one column.** Each entry is a host and, when SAS lists one, a path:

```jsonc
// Outnorth, market dk            // Outnorth, market se
[{ "domain": "outnorth.com", "path": "/dk" }]
                                  [{ "domain": "outnorth.se" }, { "domain": "outnorth.com" }]
// Bokus Play, market se          // Bokus, market se
[{ "domain": "bokus.com", "path": "/play" }]
                                  [{ "domain": "bokus.com" }]
```

- **No `market` inside an entry.** The row already is one Market, so every
  entry belongs to that Market. Repeating it would only allow contradictions.
- **No separate `subdomain`.** A Domain is the full host, subdomain included;
  `www` is dropped. Splitting a host into subdomain and domain needs the
  public suffix list (`co.uk`), and nothing uses the parts.
- **No query string.** SAS lists none, and none decides a Partner.
- **Paths are stored as SAS lists them**, with no guessing about which are
  Market paths. A Domain that only another Market lists is added without a path.
- **Picking a Campaign for a page** is the matching helper's job (section 7):
  an entry whose path the page is under, then an entry without a path, then
  an entry with another path. So `outnorth.com/dk` and `outnorth.com/` both
  find Outnorth, and `bokus.com/play` finds Bokus Play.

**Points.**

| Column | Meaning |
|---|---|
| `basePoints` | The normal points. |
| `bonusPoints` | The points while a Bonus runs. SAS gives the raised total (15 becomes 30), not an extra amount, so "additional" would be wrong. |
| `bonusEndsOn` | The Bonus's last day. Named for the Bonus because the row itself does not expire; `On` because SAS gives a date, not a time. |

**Only valid data is kept.** There is no disabled or hidden flag.

- A Campaign that SAS no longer lists is deleted by the next Run.
- A Bonus that has ended is cleared by the next Run, and the API leaves out a
  Bonus whose end date has passed.
- The table is rebuilt from SAS plus the Manual domains in the workflow's
  code. There is nothing to edit by hand; to stop showing a Partner, add it
  to a short skip list in that code.

Other points:

- **No `partners` table.** A Partner is the rows that share a `partner_id`.
- **Markets are defined once**, as the zod enum `Market` in `db/schema.ts`,
  reused by the table, the API query, the workflow and the SAS client.
- **The JSON column has no index**, and needs none: the extension asks for a
  whole Market, never for one Domain per page.

## 5. Campaigns workflow

`workflows/campaigns.ts`, written new. It reads SAS's domain lists and shop
lists and makes the `campaigns` table match them.

```ts
export default defineWorkflow({
  params: z.object({ markets: z.array(Market).default(Market.options), dryRun: z.boolean().default(false) }),
  async run({ payload }, step) { … },
});
```

1. **fetch** (one step per Market, with retries): parse each response with a
   zod schema and return only the fields we keep. A changed upstream format
   throws `NonRetryableError`, so it fails once, clearly.
2. **diff** (one step): build each Campaign with its Domains (the listed ones,
   those from other Markets, and the Manual domains from code), read the
   current rows, and return the rows to upsert and delete.
3. **guard** (in the run body): stop if a Market is empty or more than half
   its Campaigns would be deleted.
4. **apply** (steps of at most 40 statements; skipped when `dryRun`): upserts,
   then deletes. A retried step is safe.

There is no runs table. Each Run writes structured logs (section 11), and
Cloudflare keeps every workflow instance with its steps, result and errors.
The cron file starts the workflow with a date-based id (`campaigns-2026-12-19`),
so a double fire starts one instance.

Not documented: whether `db.batch()` counts as one query against the Free
plan's 50 per invocation. The chunk size stays inside the limit either way.

## 6. API

One endpoint. The path names the collection; query parameters are filters.

| Request | Returns | Used by |
|---|---|---|
| `GET /api/v1/campaigns?market=se` | Every Campaign of the Market, each with its Domains. | extension (every 6 hours at most), app |
| `GET /api/v1/campaigns?market=se&bonus=true` | Only Campaigns with a running Bonus. | website, app |
| `GET /api/v1/campaigns?domain=outnorth.com` | Campaigns that have this Domain, in any Market. | website, debugging |
| `GET /api/v1/campaigns?partner=01896307-…` | One Partner's Campaigns. | website, app |

Filters combine. Without `market` the list covers all Markets.

```jsonc
// GET /api/v1/campaigns?market=se
{ "campaigns": [
  { "partnerId": "01896307-…", "market": "se", "name": "Outnorth", "url": "https://…",
    "kind": "variable", "basePoints": 15, "bonusPoints": 30, "bonusEndsOn": "2026-12-31",
    "domains": [{ "domain": "outnorth.se" }, { "domain": "outnorth.com" }] }
] }
```

```ts
// routes/api/v1/campaigns.ts
export const GET = defineHandler.withValidator({
  query: z.object({
    market: Market.optional(),
    domain: z.string().optional(),
    partner: z.string().optional(),
    bonus: z.stringbool().optional(),
  }),
})(async (c, { query }) => ({ campaigns: await findCampaigns(query) }));
```

- **Input** is query parameters, validated with zod. Errors use Void's own
  shape, `{ "error": "…", "issues": […] }`.
- **No custom headers**, so no CORS preflight. Standard `If-None-Match` only.
- **Responses** are objects, never bare arrays, so fields can be added. The
  server decides what the list holds; Cross-market partners or more fields can
  be added later without a new client.

**Versioning.** The major version is the first path segment after `/api`:
`/api/v1/…`, files under `routes/api/v1/`. One number for the whole API.

- Stays in `v1`: new endpoints, new optional filters, new response fields, new
  enum values. Clients ignore what they do not know.
- Needs `v2`: a field removed or renamed, a type or meaning changed, a new
  required input, a changed default.
- When `v2` ships, `v1` answers with `Deprecation` (RFC 9745) and `Sunset`
  (RFC 8594) headers until its end date. Nothing is built for this now.

**Caching**, all from existing parts:

| Part | What it does |
|---|---|
| Hono `etag()` | 304 with no body when nothing changed, which is most refreshes. |
| `Cache-Control: max-age=3600` | The device keeps a list for an hour. There is no cache at the edge: Hono `cache()` served lists from before a Run for up to an hour, so it is removed. |

A Market's list is about 20 KB gzipped (Sweden). A request reads that Market's
rows once; there are no per-page queries, so the JSON column's lack of an
index does not matter.

## 7. Matching on the device

The extension fetches `GET /api/v1/campaigns?market=…` every 6 hours at most and
matches locally. No page visit reaches our server, the pill works offline, and
the App Store label stays "Data Not Collected".

**Storage**, two keys per Market:

| Key | Holds | Read |
|---|---|---|
| `matchIndex.{market}` | host → positions in the Campaign list (about 10 KB) | on every page |
| `campaigns.{market}` | the Campaigns | only on a match, on Google, in the popup |

**The helper**: `packages/utils/match.js`, plain JS with no dependencies and
no build, typed with JSDoc. `packages/utils` also holds general formatters
and helpers. The website imports it; the
extension's build writes a copy into the bundle (without the `export` keywords).

| Function | Does |
|---|---|
| `normalizeHost(host)` | Lowercases, drops `www.`, and turns an international name into its ASCII form through `URL`. |
| `buildIndex(campaigns)` | Builds the host map and the name map once, when a list is stored. |
| `matchUrl(index, url)` | Finds the Campaign for a page. |
| `matchName(index, name)` | Finds the Campaign for a Partner name. |

`matchUrl`, step by step:

1. Take the host, normalised. Look it up; if absent, drop the leftmost label
   and try again, down to two labels (`a.shop.samsung.com` → `shop.samsung.com`
   → `samsung.com`). The first host found wins, so a listed subdomain beats
   its parent.
2. Among that host's Campaigns, pick by path: an entry whose path the page is
   under (longest first), then an entry without a path, then any other. A path
   matches whole segments only: `/play` matches `/play/x`, not `/playground`.
3. Return the Campaign, or nothing.

`matchName`, for places that show a name and no usable link (some Google
results, search in the app and popup):

1. Normalise both sides: lowercase, remove accents (`Åhléns` → `ahlens`),
   remove everything but letters and digits, and drop a trailing country ending
   or company form (`.se`, `.com`, `AB`, `AS`, `ApS`, `Oy`).
2. Exact match on the normalised name only. No fuzzy or partial matching: a
   wrong pill promises points the user cannot earn.
3. If two Campaigns share a normalised name, return nothing.

Never matched: IP addresses, `localhost`, and a bare top-level name.

**Cost of a match.** Nothing scans the list.

- `buildIndex` runs once per refresh (every 6 hours at most) and is the only step
  that visits every Campaign.
- `matchUrl` is a keyed lookup per host label: at most four or five lookups
  for a page, whatever the list size. No regular expression runs over the list.
- `matchName` is one keyed lookup on the normalised name.
- The stored host index is a plain object, so reading it needs no rebuild.

**Run only where relevant.** Not built; see the status in section 14. The idea was: the content script is not declared for all sites.
The background script registers it with `scripting.registerContentScripts`
(Safari 16.4+) for the listed hosts, plus Google and the SAS shop. The browser
then does the host check natively and starts no extension code on other pages.
The registration is renewed when the list changes. If Safari's site-access
model blocks this, the fallback is the rules in section 9, which cost one
small storage read per page.

Cases the helper must pass (tests are deferred, so these are the checklist):

| Input | Result |
|---|---|
| `https://www.outnorth.com/se/jackor` | Outnorth |
| `https://m.shop.samsung.com/` with `shop.samsung.com` listed | Samsung |
| `https://bokus.com/play/abc` | Bokus Play |
| `https://bokus.com/playground` | Bokus |
| `https://outnorth.com.evil.example/` | nothing |
| `https://xn--hlens-lra.se/` with `åhlens.se` listed | Åhléns |
| name `Åhléns`, name `ahlens.se` | Åhléns |
| name `Out` | nothing |

`declarativeContent` cannot show the pill, so it is not used.

## 8. Abuse and rate limits

The API is public and read-only. The risk is using up the Free plan's 100,000
requests a day, which would also take the website down. With local matching a
user makes 1 to 4 requests a day, so that covers about 25,000 daily users.

1. **Cloudflare first.** One rate limiting rule in the dashboard, no code:
   path starts with `/api/`, counted per IP over 10 seconds. It blocks before
   the Worker runs, so blocked requests cost nothing. These are the Free
   plan's fixed settings.
2. **In the Worker, only if the rule is not enough.** Hono has no built-in
   rate limiter. The third-party `hono-rate-limiter` exists, but Void's docs
   say its default store fails on Workers. Void's documented way is the
   Workers Rate Limiting binding: a `ratelimits` entry in `void.config.ts` and
   one `c.env.LIMITER.limit({ key })` call in a middleware. A limited request
   has already been counted, so this protects the database, not the quota.

Hono built-ins we use instead of writing our own: `cors`, `etag`, `cache`,
`secure-headers`, `timeout`.

## 9. Keeping Safari fast

The extension stays vanilla JS and CSS. Rules for phase 6:

1. `run_at: document_idle`, top frame only.
2. First action: read `matchIndex.{market}` and run the host step of `matchUrl`. No
   match: no DOM change, no observer, no timer, no network. (The page still sends
   the `report-permissions` message that Setup needs.)
3. On a match, wait for the `load` event and for the tab to be visible, then
   read `campaigns.{market}` and show the pill. (`requestIdleCallback` is not
   in released Safari.)
4. A page never fetches and never waits for the background script.
5. Refresh is lazy: a page that sees data older than 6 hours sends one
   fire-and-forget message; the background script does one conditional GET
   with a 10-second timeout and rebuilds both keys.
6. A 429 or 5xx pauses refreshes for 15 minutes, doubling up to 6 hours.
7. Stored data is used for up to 14 days offline.
8. A Bonus past its end date is hidden on the device, whatever is stored.

Today, by comparison, every page sends a message to the background script,
reads the whole 341 KB feed and loops over all 985 Domains.

Test: on a non-Partner page the extension makes 0 requests and sends 0
messages; on a Partner page the pill appears with the network off.

## 10. Website and localisation

Lingui, set up by following <https://lingui.dev/setup.md>:

- Packages: `@lingui/core`, `@lingui/react`, `@lingui/cli`, `@lingui/vite-plugin`
  with `lingui({ macroTransform: true })`.
- `lingui.config.ts`: `sourceLocale: 'en'`, `locales: ['en', 'sv', 'nb', 'da', 'fi']`,
  PO catalogs in `src/locales/{locale}/messages`, falling back to `en`. Only the
  translated languages (`en`, `sv`) have a catalog; a page in `nb`, `da` or `fi`
  shows English, says `lang="en"` and has its canonical link on the English page.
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
| Verify page | `/verify/` | `/sv/verify/`, … |
| Disclaimer | `/disclaimer/` | `/sv/disclaimer/`, … |
| Partners (new) | `/partners/` | `/sv/partners/`, … |

The Verify page replaced the Test page; `/test-extension/` redirects to it, for
installed versions of the app. It keeps the contract with the extension: host
`eurobonus.pompa.se` and `<html data-ebfinder-access>`. The status box is the
React component `src/verify/VerifyPanel.tsx`.

Privacy text: only the paragraph that says "static file, no application
server, no database" changes. The App Store label stays "Data Not Collected".

Not documented, so phase 1 starts with a spike: the Lingui macro plugin next to
Void's plugins, `.po` imports in the Worker bundle, and `routing.rewrites`
together with `routing.trailingSlash`.

## 11. Observability

`void/log`, one JSON line per event, read in Cloudflare Workers Logs. This is
the record of a Run; there is no runs table.

```ts
const log = logger.child({ component: 'workflow.campaigns', instanceId });
log.info('market.fetched', { market, shops, domains });
log.warn('guard.stopped', { market, wouldDelete, total });
```

| Where | Events |
|---|---|
| Workflow | `run.started`, `market.fetched`, `diff.built` (with counts), `guard.stopped`, `run.finished`, `run.failed` |
| API | `api.request` with route, Market, status, duration |
| Upstream | `upstream.invalid` with the zod issues |

Cloudflare's own invocation logs record the full URL and the client IP for up
to 7 days. Turn them off (`observability.logs.invocation_logs = false`).

## 12. Other improvements worth including

| Improvement | Why | When |
|---|---|---|
| Campaign history and a "new and ending soon" list | Needs a history table; not in the first data model. | later |
| Write endpoints behind sign-in (Void has auth) | Completes CRUD; replaces editing in D1 Studio. | later |
| Public partners page per Market | Makes the site useful on its own; shows the cross-market reach. | phase 4 |
| Partner logos | SAS provides them. Add the column when a page shows them. | later |
| Failure alert when a Run fails or the guard stops it | Otherwise a failure is only a log line. | later |
| Dry run of the workflow | Test against live SAS data without writing. | phase 2 |
| Security headers and CSP | Void has a guide; cheap. | phase 4 |
| Rename `FEED_HOST` to `API_HOST` in the Xcode config | Matches the glossary. | phase 6 |
| Extension `_locales` generated from Lingui catalogs | One translation source. | later |
| CI: `vp check` and deploy on merge | Replaces the Pages workflow. | phase 5 |
| Tests | Deferred until you decide how tests are written and run. | – |

## 13. Deploy and cutover

1. `void deploy --platform cloudflare`: builds, creates D1, applies migrations.
2. Start the workflow once; compare counts with today's feed (727 Partners).
3. Move `eurobonus.pompa.se`: remove it from GitHub Pages, confirm the
   `github.io` DNS record is gone, `void domain add eurobonus.pompa.se`.
4. Done on this branch: `.github/workflows/pages.yml`, `scripts/build-site.mjs`, the page sources and `docs/` are deleted. The icons are in `apps/web/public/`.
5. Keep the deployed `eb-feed` worker until no released build reads it. Tag `main` before this branch replaces it.

## 14. Order of work

| Phase | Result | Verified by |
|---|---|---|
| 1 | Monorepo root, `apps/web` scaffold, the Lingui spike: one page rendered on the server in two Locales | dev server; `vp check`; CPU time of a page render |
| 2 | Schema, migration, Campaigns workflow with logging | local run fills D1; a second run writes nothing |
| 3 | API v1 routes with validation, cors, etag, cache | requests against the local server |
| 4 | All website pages in five Locales, partners page | every URL in section 10 renders; Test page handshake |
| 5 | Deploy, rate limiting rule, domain move, CI | section 13 |
| 6 | The matching helper; extension and app on API v1 by sections 7 and 9; delete the deployed `eb-feed` worker | separate change |

**Status.** Phases 1 to 4 are merged (`main`, pull request 57; the old `main` is the tag `v1-final`). Phase 6 is in the extension: the Campaigns are read before `load` (the return from SAS must redirect early) and the pill waits for `load`; `campaigns.js` loads the list through API v1, `match.js` is copied from `packages/utils` at build time, and the build setting is `API_HOST` (was `FEED_HOST`). Phase 5 is done: CI deploys `main`, `eurobonus.pompa.se` is the Worker's custom domain, and one rate limiting rule covers `/api/` (20 requests per 10 seconds per IP address). Not built from section 7, by decision: `scripting.registerContentScripts`. It needs the `scripting` permission and `host_permissions` in the manifest, and with sites listed there Safari's settings show one row per site and no single row for all websites. The manifest keeps the `<all_urls>` content script; on a page that is not a Partner, Google or SAS page it stops after two storage reads and a host lookup.

## 15. Risks

- **10 ms CPU on Workers Free.** A server-rendered React page or zod-parsing a
  shop list may exceed it. Measured in phases 1 and 2; the answer may be
  Workers Paid.
- **Not documented in Void**: `vp create void`, Lingui with Void's rendering,
  Hono `etag` and `cache` on API routes, `db.batch()` counting. Each has a spike or a fallback above.
- **No Worker previews**: the first real test is the workers.dev deploy.
- **Translations**: three new languages of legal text need a human check.
- **Hostname move**: the site is briefly down during the switch.

## 16. Review history

Three reviewers scored an earlier draft (caching 2, rate limiting 4, workflow
4, privacy 4, Safari 4, data model 5, lookup 5, endpoints 6, naming 6, Lingui
6, versioning 8, monorepo 8). Their corrections are applied. One of their
recommendations was then overruled by you: the data model is simpler than
they proposed. Resolving each Partner visit through the API was tried in a
later draft and dropped for matching on the device, as the reviewers advised.
