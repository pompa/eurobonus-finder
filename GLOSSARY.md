# EuroBonus Finder

An iOS app plus Safari extension that shows which shops are EuroBonus partners while the user browses and searches, and helps them earn points through SAS Online Shopping.

This file is the single list of names we use in code, data, the API, the app and in text. Use the term as written; do not use the words under _Avoid_. Add a term here before you introduce it in code.

## Language

### Shopping

**Partner**:
A shop where purchases earn EuroBonus points through SAS Online Shopping.
_Avoid_: Shop (when the partner status matters), store, merchant

**Badge**:
The EB mark the extension places next to a Partner in Google search results.

**EB pill**:
The small blue button the extension shows on a Partner's website, just above Safari's bottom bar; tapping it activates. It hides with Safari's bars while scrolling.
_Avoid_: Banner, smart banner, bubble, floating button, FAB

**EB banner**:
The strip that comes down from the top of a Partner's website for a moment to say that EuroBonus is enabled, with a button that opens the extension. On a Mac the EB pill takes the same shape.
_Avoid_: Pull-down, blue line, toast

**SAS Shopping return**:
The user goes from a Partner's website to SAS Online Shopping, logs in there, and is sent back to the Partner.
_Avoid_: SAS return, affiliate return, pending return

### Markets and languages

**Market**:
One of the four EuroBonus country programmes: `se`, `no`, `dk`, `fi`. A user has one Market. Shown to users as "region".
_Avoid_: Country, region (in code and data), locale

**Locale**:
The language of text we show: `en`, `sv`, `nb`, `da`, `fi`. A Locale is not a Market: a user in the `no` Market can read `en`.
_Avoid_: Language code `no` or `dk` (those are Markets)

**Cross-market partner**:
A Partner that has no Campaign in the user's Market but has one in another Market.
_Avoid_: Foreign partner, partner elsewhere

### Partner data

**Campaign**:
What a Partner gives in one Market now: its base points, and its Bonus when one runs. A Partner has at most one Campaign per Market. A Variable campaign gives points per 100 of the currency spent; a Fixed campaign gives a set number of points, usually to a new customer.
_Avoid_: Offer, deal, rate, commission, promotion

**Bonus**:
Raised points on a Campaign until an end date. The bonus points replace the base points; they are not added to them.
_Avoid_: Boost, additional points, campaign (for the raised points only)

**Domain**:
An address that leads to a Campaign: a host (`outnorth.com`, `shop.samsung.com`) and, when SAS lists one, a Path. The host includes a subdomain when there is one. `www` and the bare domain are the same and are written without `www`.
_Avoid_: URL, site, domain key

**Path**:
The optional path prefix of a Domain (`/dk`, `/play`). It makes a Campaign the better match for pages under it; it does not exclude other pages of the host.

**Manual domain**:
A Domain we added by hand, in the workflow's code, because SAS lists the Partner under an address that only redirects to the real shop, or does not list one.
_Avoid_: Extra domain, alias, override

**Listing market**:
The Market whose SAS list carries a Domain. It can differ from the Market of the Campaign we show: `outnorth.com` is listed in Denmark and also leads to the Swedish Campaign.

**Match**:
To find the Campaign for a page or a Partner name, on the device, with the matching helper (`matchUrl`, `matchName`).
_Avoid_: Resolve, lookup

**Campaigns workflow**:
The nightly job that reads the Upstream lists and makes the Campaigns in our database match them.
_Avoid_: Sync, feed job, reconcile job, scraper

**Upstream**:
SAS's two public lists per Market: the domain list (domain → shop id) and the shop list. One upstream shop is one Partner; "shop" is used only for this upstream data.

**Run**:
One execution of the Campaigns workflow. Its record is its structured logs and the workflow instance on Cloudflare; we keep no table of Runs.

**Guard**:
The check that stops a Run before it writes, when a Market comes back empty or more than half its Campaigns would be deleted.

**Dry run**:
A Run that works out the changes and writes nothing.

**Partner id**:
SAS's shop id. It is the same in every Market.

**API v1**:
The versioned JSON API under `/api/v1/` on the API host. A new number is used only for a breaking change.

**API host**:
The host that serves the website and the API: `eurobonus.pompa.se`.

**Feed (v0)**:
The JSON files the old `eb-feed` worker publishes for released app versions. New code does not use it.

### Names in code

One table, `campaigns`; a row is a Campaign.

| Term | Column or value |
|---|---|
| Partner | `partner_id`; a Partner is the rows that share it |
| Campaign | key (`partner_id`, `market`); `kind` is `variable` or `fixed` |
| Base points | `base_points` |
| Bonus | `bonus_points`, `bonus_ends_on` |
| Domain | an entry in `domains`: `{ domain, path? }` |
| Market | `market`: `se`, `no`, `dk`, `fi`; defined once as `Market` in `db/schema.ts` |
| Locale | `en`, `sv`, `nb`, `da`, `fi` (`fi` is both a Market and a Locale) |
| Language | a Locale with a translation: all five; `languages` in `src/i18n.ts` |
| Upstream | `fetchUpstream(market)` returns `{ domainList, shops }`; a shop is Upstream's word for a Campaign |
| Manual domain | `manualDomains` in `workflows/_campaigns/manual-domains.ts` |
| Guard | `stopReason(summary)` in `workflows/_campaigns/guard.ts` |
| Match index | `matchIndex.{market}` in the extension's storage; built by `buildIndex` in `packages/utils/match.js` |

### Getting started

**Setup**:
The app's first-run flow: choosing a region, turning on the extension, granting it website access, and confirming that on the Verify page. Shown until finished; a Reset or "Set up again" shows it again.
_Avoid_: Onboarding, intro

**Verify page**:
The page at `/verify/` on eurobonus.pompa.se that Setup opens in Safari to confirm the extension runs on every website. It also reads the browser and device from the User-Agent and tells the user when the extension can't run there. The app's code calls it the Test page; its old URL, `/test-extension/`, redirects here.
_Avoid_: Verification page, permission check

**Tutorial**:
The coaching the extension does in Safari to show the user how Badges, the EB pill and the SAS Shopping return work. The app starts it; the extension runs it.
_Avoid_: Guided test, tour, try-out, extension onboarding

**Tutorial step**:
A single thing the Tutorial teaches, in order: tapping a Badge, tapping the EB pill, the SAS Shopping return, and closing the done dialog. A step is completed by the real tap, never by closing its Coachmark.

**Tutorial progress**:
One object of timestamps, one per completed Tutorial step, plus `dismissed` for Skip tour. The app and the extension share one copy. The Tutorial is over when it is finished or dismissed.

**Coachmark**:
A popover in the Tutorial, anchored to the thing it explains, on a blurred overlay. Closing a Coachmark shows the Hint for its step.
_Avoid_: Popover, tooltip, tip

**Hint**:
A one-line bubble in the Tutorial pointing at the thing to tap next, with no overlay. It goes away when that thing is tapped.
_Avoid_: Tooltip, nudge, callout

**Reset**:
Wiping everything the app and the extension have stored, so the user starts again from Setup. Shown to users as "Reset settings".
_Avoid_: Reset onboarding, reset setup
