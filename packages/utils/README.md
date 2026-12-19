# @eb/utils

Plain ES modules. No dependencies. No build step. JSDoc types.

`match.js`

- `normalizeHost(host)`: lowercase, no `www.`, ASCII; `null` for IP, localhost, one label. O(1).
- `normalizeName(name)`: no accents, no TLD or company form, letters and digits only. O(1).
- `buildIndex(campaigns)`: builds host and name maps. One pass over the list; run once per refresh.
- `matchHost(index, url)`: keyed lookups, parent labels down to two. At most 4 or 5 lookups.
- `matchUrl(index, url)`: `matchHost`, then path preference. Returns a list position or -1.
- `matchName(index, name)`: one keyed lookup. Returns a list position or -1.

`format.js`

- `effectivePoints(campaign, today?)`: bonus points while the bonus runs, else base points.
- `hasBonus(campaign, today?)`: true while the bonus runs.

No function throws on bad input. Only `buildIndex` visits every campaign.
