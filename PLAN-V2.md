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
| 2 | Which pages call the API (section 7) | Only pages whose host is on a small Domain list kept on the device. Calling on every page would send all browsing to our server and use the Free quota at about 500 users. |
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

Only the folders Void's Project Structure page names, used the way its guides do:

```
routes/api/v1/campaigns.ts         GET /api/v1/campaigns
routes/api/v1/domains.ts           GET /api/v1/domains
routes/api/v1/_middleware.ts       cors, etag, cache (Hono built-ins)
pages/[locale]/…                   website pages; each has a .server.ts loader
pages/layout.tsx
middleware/01.locale.ts            validates the Locale, loads its catalog
db/schema.ts                       the Drizzle table, the Market enum, and the zod schemas derived from them
db/migrations/, db/seed.ts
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
  logoUrl: text(),
  kind: text({ enum: ['variable', 'fixed'] }).notNull(),
  basePoints: integer().notNull(),
  bonusPoints: integer(),                            // points while a Bonus runs; replaces basePoints, is not added to it
  bonusEndsOn: text(),                               // 'YYYY-MM-DD'
  domains: text({ mode: 'json' }).$type<Domain[]>().notNull(),
}, (t) => [primaryKey({ columns: [t.partnerId, t.market] })]);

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
- **Picking a Campaign for a page**, in this order: the user's Market before
  other Markets; then an entry whose path the page is under, then an entry
  without a path, then an entry with another path. So `outnorth.com/dk` and
  `outnorth.com/` both find Outnorth, and `bokus.com/play` finds Bokus Play.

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
- **Cost of the JSON column:** SQLite cannot index inside it, so finding a
  Domain reads all rows (about 1,100). The Free plan's 5 million rows a day
  covers about 4,500 lookups that miss the cache. If that gets tight, the fix
  is a `domains` table or Workers Paid.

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

Two read endpoints.

| Request | Returns | Used by |
|---|---|---|
| `GET /api/v1/campaigns?domain=outnorth.com&market=se` | The Campaigns for that Domain. We decide what goes in: the user's Market first, then other Markets. `domain` can be repeated (up to 20) for a search results page. An unknown Domain gives an empty list. When Campaigns share a host, all are returned with their Domains, and the device picks by the rule in section 4; the page's path is never sent. | extension |
| `GET /api/v1/campaigns?market=se&bonus=true&partner=…` | Without `domain`: a list, filterable by Market, Bonus and Partner. | website, app |
| `GET /api/v1/domains` | The hosts we know, as strings. | extension (section 7) |

```jsonc
// GET /api/v1/campaigns?domain=outnorth.com&market=se
{ "campaigns": [
  { "partnerId": "01896307-…", "market": "se", "name": "Outnorth", "url": "https://…", "logoUrl": "https://…",
    "kind": "variable", "basePoints": 15, "bonusPoints": 30, "bonusEndsOn": "2026-12-31",
    "domains": [{ "domain": "outnorth.se" }, { "domain": "outnorth.com" }] },
  { "partnerId": "01896307-…", "market": "no", "name": "Outnorth", … }
] }
```

```ts
// routes/api/v1/campaigns.ts
export const GET = defineHandler.withValidator({
  query: z.object({
    domain: z.union([Domain, z.array(Domain).max(20)]).optional(),
    market: Market.optional(),
    bonus: z.stringbool().optional(),
    partner: z.string().optional(),
  }),
})(async (c, { query }) => ({ campaigns: await findCampaigns(query) }));
```

- **Input** is query parameters, validated with zod. Errors use Void's own
  shape, `{ "error": "…", "issues": […] }`.
- **Preferences as headers**: none for now. A custom header on a cross-origin
  request costs a second (preflight) request unless the extension holds a host
  permission for our host. Section 7 adds that permission, so a header such as
  `EB-Market` is possible later; the query is simpler and cacheable.
- **Responses** are objects, never bare arrays, so fields can be added.

**Versioning.** The major version is the first path segment after `/api`:
`/api/v1/…`, files under `routes/api/v1/`. One number for the whole API.

- Stays in `v1`: new endpoints, new optional inputs, new response fields, new
  enum values. Clients ignore what they do not know.
- Needs `v2`: a field removed or renamed, a type or meaning changed, a new
  required input, a changed default.
- When `v2` ships, `v1` answers with `Deprecation` (RFC 9745) and `Sunset`
  (RFC 8594) headers until its end date. Nothing is built for this now.

**Caching and placement**, all from existing parts:

| Part | What it does |
|---|---|
| Hono `etag()` | 304 with no body when nothing changed. |
| Hono `cache()` | Keeps each response in Cloudflare's cache at that location for an hour, keyed on the full URL, so repeat lookups skip the database. Works on a custom domain. |
| `Cache-Control: public, max-age=3600` | The device keeps the answer for an hour. |
| `placement: { mode: 'smart' }` in `void.config.ts` | Runs the Worker near the database once traffic comes from several places. With Nordic users and a European database the gain is small; it costs nothing. |

A cached answer still counts as a Worker request; the cache saves database
reads and time, not quota.

## 7. How the extension uses the API

The extension resolves through the API, as you prefer. The open point is which
pages ask.

| | Every page asks | **Only pages on the Domain list ask (recommended)** |
|---|---|---|
| Server sees | Every site the user visits | Visits to Partner sites |
| Requests | One per page view: about 500 users fill the Free plan's 100,000 a day | A few per user per day |
| On the device | Nothing | A list of about 1,000 Domains (5 KB gzipped), refreshed daily |
| Non-Partner pages | A background call each | One small storage read, nothing else |

Flow:

1. The background script keeps the list from `GET /api/v1/domains`.
2. A page checks its own host against the list. No match: nothing more happens.
3. Match: after the page has loaded and is visible, it asks the background
   script, which answers from its stored copy (kept one hour) or calls
   `GET /api/v1/campaigns?domain=…&market=…`.
4. The pill shows when the answer arrives. A search results page sends its
   matching Domains in one call.

On the two pages you linked:

- **Host permissions.** Adding `host_permissions: ["https://eurobonus.pompa.se/*"]`
  lets the background script call our API directly. This is the right place
  for the call: a page's own security policy cannot block it.
- **`declarativeContent`** shows or changes the toolbar button on matching
  pages without reading them. Its action for injecting a script is
  experimental and not in stable Chrome, and I could not confirm that Safari
  supports the API at all. It cannot show the pill.
- **A closer fit, later:** `scripting.registerContentScripts` (Safari 16.4+)
  can register the content script for Partner Domains only, so no extension
  code runs anywhere else. It changes how site access is granted in Safari, so
  it is its own step after v1.

What changes for privacy:

- The privacy text and the App Store label must say that visits to Partner
  sites are sent to our server. Apple counts this as Browsing History unless
  nothing is kept.
- To keep nothing: Cloudflare's invocation logs off, no Domain in our own
  logs, no cookies, no client id.
- Using these calls to target a user would need consent. Targeting by Market
  does not.

Risk: iOS Safari unloads the background script and sometimes fails to wake it.
The stored answer covers repeat visits; a first visit shows no pill if the
call fails.

## 8. Abuse and rate limits

The API is public and read-only. The risk is using up the Free plan's 100,000
requests a day, which would also take the website down.

1. **Cloudflare first.** One rate limiting rule in the dashboard, no code:
   path starts with `/api/`, counted per IP over 10 seconds. It blocks before
   the Worker runs, so blocked requests cost nothing. These are the Free
   plan's fixed settings.
2. **In the Worker, only if the rule is not enough.** Hono has no built-in
   rate limiter. The third-party `hono-rate-limiter` exists, but Void's docs
   say its default store fails on Workers. Void's documented way is the
   Workers Rate Limiting binding: a `ratelimits` entry in `void.config.ts` and
   one `c.env.LIMITER.limit({ key })` call in a middleware. Either way a
   limited request has already been counted, so this protects the database,
   not the quota.

Hono built-ins we use instead of writing our own: `cors`, `etag`, `cache`,
`secure-headers`, `timeout`.

Also: zod rejects bad input before any database read, and unknown Domains are
answered from the cache after the first time.

## 9. Keeping Safari fast

The extension stays vanilla JS and CSS. Rules for phase 6:

1. `run_at: document_idle`, top frame only.
2. First action: one storage read of the Domain list and a host match. No
   match: no message, no DOM change, no observer, no timer, no network.
3. On a match, wait for the `load` event and for the tab to be visible, then
   ask the background script. (`requestIdleCallback` is not in released Safari.)
4. Only the background script calls the API: one call per Domain at a time,
   10-second timeout, low priority, no retry within a page view.
5. An answer is stored per Domain for an hour and shown at once on the next
   visit while it refreshes.
6. A 429 or 5xx pauses calls for 15 minutes, doubling up to 6 hours.
7. A Bonus past its end date is hidden on the device, whatever is stored.

Today, by comparison, every page sends a message to the background script,
reads the whole 341 KB feed and loops over all 985 Domains.

Test: on a non-Partner page the extension makes 0 requests and sends 0
messages.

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

Privacy text and the App Store label change as section 7 describes.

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
| API | `api.request` with route, Market, status, duration; never the Domain |
| Upstream | `upstream.invalid` with the zod issues |

Cloudflare's own invocation logs record the full URL and the client IP for up
to 7 days. Turn them off (`observability.logs.invocation_logs = false`).

## 12. Other improvements worth including

| Improvement | Why | When |
|---|---|---|
| Campaign history and a "new and ending soon" list | Needs a history table; not in the first data model. | later |
| Write endpoints behind sign-in (Void has auth) | Completes CRUD; replaces editing in D1 Studio. | later |
| Content script registered for Partner Domains only | No extension code on other sites. | later |
| Public partners page per Market | Makes the site useful on its own; shows the cross-market reach. | phase 4 |
| Partner logos | SAS provides them; the old feed dropped them. | phase 2 |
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
4. Delete `.github/workflows/pages.yml`, `scripts/build-site.mjs`, `docs/`.
5. Keep the old `eb-feed` worker until no released build reads it.

## 14. Order of work

| Phase | Result | Verified by |
|---|---|---|
| 1 | Monorepo root, `apps/web` scaffold, the Lingui spike: one page rendered on the server in two Locales | dev server; `vp check`; CPU time of a page render |
| 2 | Schema, migration, Campaigns workflow with logging | local run fills D1; a second run writes nothing |
| 3 | API v1 routes with validation, cors, etag, cache | requests against the local server |
| 4 | All website pages in five Locales, partners page | every URL in section 10 renders; Test page handshake |
| 5 | Deploy, rate limiting rule, domain move, CI | section 13 |
| 6 | Extension and app on API v1 by the rules in sections 7 and 9; privacy text; retire `workers/eb-feed` | separate change |

## 15. Risks

- **10 ms CPU on Workers Free.** A server-rendered React page or zod-parsing a
  shop list may exceed it. Measured in phases 1 and 2; the answer may be
  Workers Paid.
- **iOS background script.** A first visit shows no pill if Safari fails to
  wake it (section 7).
- **Not documented in Void**: `vp create void`, Lingui with Void's rendering,
  Hono `etag` and `cache` on API routes, `db.batch()` counting. Each has a spike or a fallback above.
- **No Worker previews**: the first real test is the workers.dev deploy.
- **Translations**: three new languages of legal text need a human check.
- **Hostname move**: the site is briefly down during the switch.

## 16. Review history

Three reviewers scored an earlier draft (caching 2, rate limiting 4, workflow
4, privacy 4, Safari 4, data model 5, lookup 5, endpoints 6, naming 6, Lingui
6, versioning 8, monorepo 8). Their corrections are applied. Two of their
recommendations were then overruled by you: the data model is simpler than
they proposed, and the extension resolves through the API instead of keeping
all Market data on the device. Section 7 keeps the costs of that choice visible.
