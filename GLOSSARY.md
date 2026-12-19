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
A Partner that has no Offer in the user's Market but has one in another Market.
_Avoid_: Foreign partner, partner elsewhere

### Partner data

**Offer**:
What a Partner gives in one Market. A Variable offer gives points per 100 of the currency spent; a Fixed offer gives a set number of points, usually to a new customer. A Partner has at most one Offer per Market.
_Avoid_: Deal, rate, commission

**Campaign**:
A period in which a Partner's Offer in one Market gives more points than usual. It has an end date. An Offer can have had many Campaigns; at most one is open at a time.
_Avoid_: Promotion, boost, deal

**Domain**:
A website address that leads to a Partner in a Market: a host without `www.`, with a first path segment only when two Partners share the host (`bokus.com/play`).
_Avoid_: URL, site, host (for the stored value), domain key

**Manual domain**:
A Domain we added by hand because SAS lists the Partner under an address that only redirects to the real shop, or does not list one.
_Avoid_: Extra domain, alias, override

**Listing market**:
The Market whose SAS list carries a Domain. It can differ from the Market of the Offer we show: `outnorth.com` is listed in Denmark and also leads to the Swedish Offer.

**Resolve**:
To find the Partner, Offer and Campaign for a Domain in a Market.
_Avoid_: Match (for the server side), lookup

**Campaigns workflow**:
The nightly job that reads the Upstream lists, works out Offers and Campaigns, and updates Partners, Offers, Domains and Campaigns in our database.
_Avoid_: Sync, feed job, reconcile job, scraper

**Upstream**:
SAS's two public lists per Market: the domain list (domain → shop id) and the shop list. One upstream shop is one Partner; "shop" is used only for this upstream data.

**Run**:
One execution of the Campaigns workflow, with its counts and result.

**Guard**:
The check that stops a Run before it writes, when a Market comes back empty or more than half its Partners would be Retired.

**Dry run**:
A Run that works out the changes and writes nothing.

**Hidden partner**:
A Partner we chose not to show (`is_hidden`). The Campaigns workflow never changes this.

**Partner id**:
SAS's shop id. It is the same in every Market.

**Retired**:
A Partner, Offer or Domain that SAS no longer lists. We keep the row and mark it; we do not delete it.
_Avoid_: Deleted, removed, inactive

**API v1**:
The versioned JSON API under `/api/v1/` on the API host. A new number is used only for a breaking change.

**API host**:
The host that serves the website and the API: `eurobonus.pompa.se`.

**Feed (v0)**:
The JSON files the old `eb-feed` worker publishes for released app versions. New code does not use it.

### Names in code

| Term | Table | Key or column |
|---|---|---|
| Partner | `partners` | `partner_id` |
| Offer | `offers` | (`partner_id`, `market`); `kind` is `variable` or `fixed` |
| Domain | `domains` | `domain`; `source` is `sas` or `manual` |
| Campaign | `campaigns` | open while `ended_at` is empty |
| Run | `runs` | `id` |
| Retired | – | `retired_at` |
| Market | – | `market`: `se`, `no`, `dk`, `fi` |
| Locale | – | `en`, `sv`, `nb`, `da`, `fi` (`fi` is both a Market and a Locale) |

### Getting started

**Setup**:
The app's first-run flow: choosing a region, turning on the extension, granting it website access, and confirming that on the Test page. Shown until finished; a Reset or "Set up again" shows it again.
_Avoid_: Onboarding, intro

**Test page**:
The page on eurobonus.pompa.se that Setup opens in Safari to confirm the extension runs on every website.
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
