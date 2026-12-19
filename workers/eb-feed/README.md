# eb-feed

Builds the partner feed the EuroBonus Finder extension reads: one JSON file
with every EuroBonus market (`se`, `no`, `dk`, `fi`).

A Cloudflare Workflow runs nightly (03:00 UTC), in one step:

1. **fetch**: downloads SAS's public partner data for all four markets (the
   browser-extension domain list + the shops list from
   `onlineshopping.loyaltykey.com`). If one market fails, nothing is published.
2. **build**: joins them into the feed (`src/normalize.ts`).
3. **publish**: uploads `v2.json` to the bucket behind the deployed app, unless
   it is unchanged or lost more than half its partners. The v1 files
   (`<market>.json`) are derived from it and published the same way, for
   extension versions released before v2.

## Feed format (v2)

```jsonc
{
  "schema": 2,
  "generatedAt": "2026-12-19T03:00:12Z",
  "markets": {
    "se": { "locale": "sv-SE", "currency": "SEK" }, // upstream locale the data was fetched with
    // no, dk, fi
  },
  "partners": {
    // Key: partner id, the same in every market. One offer per market the partner is in.
    "01896307-…": {
      "se": {
        "name": "Outnorth",
        "type": "variable", // "variable" = points per 100 of the currency, "fixed" = per new customer
        "points": 15,
        "campaign": false,
        "campaignPoints": null,
        "campaignEnds": null,
        "url": "https://onlineshopping.flysas.com/sv-SE/butiker/outnorth/…",
      },
      "dk": { "name": "Outnorth", "points": 10 /* … */ },
    },
  },
  "domains": {
    // Key: host without www., plus a first path segment only when two partners share a host.
    // Value: the markets that list the domain, and the partner each lists it for.
    "outnorth.se": { "se": "01896307-…" },
    "outnorth.com": { "dk": "01896307-…" },
  },
}
```

Lookup for a page and the user's market:

1. Find the domain: try `host/firstPathSegment`, then `host`, then the same for
   each parent domain.
2. Take the partner the user's market lists it for, else any partner listed.
3. The partner's offer for the user's market is what to show. A partner
   without one is a partner in other markets only.

Domains come from SAS's lists, plus `EXTRA_DOMAINS` in `src/normalize.ts`: a
hand-kept table for partners SAS lists under a domain that only redirects to
the real shop (`cosstores.com` → `cos.com`) or doesn't list at all.

The bucket's custom domain compresses the file (341 KB, about 56 KB gzipped).
To change the format again, publish a new file name next to this one; released
extensions keep reading the name they were built with.

## Develop

```sh
vp install
vpr build:local   # fetch + build v2.json and the v1 files into ./out (no upload)
vpr test          # vp test
vpr lint          # vp lint
vpr fmt           # vp fmt
vpr check         # vp check: format, lint, typecheck
vpr build         # vp build (Cloudflare Vite plugin) → dist/
```

## Run your own

The published app reads from the maintainers' own deployment. To host the feed
yourself you need a Cloudflare
account with R2 enabled and a domain on Cloudflare to serve the files from. The steps below use `feed.example.com` and
the default bucket name `eb-feed`; replace both with your own.

1. **Authenticate.** Either run `vp exec wrangler login`, or export an
   [API token](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)
   with Workers Scripts, Workers R2 Storage and Zone (for the custom domain)
   permissions. Keep IDs and tokens in your shell environment; never commit
   them.

   ```sh
   export CLOUDFLARE_ACCOUNT_ID=<your account id>
   export CLOUDFLARE_API_TOKEN=<your token>   # skip if you used wrangler login
   ```

2. **Create the bucket.** `wrangler.jsonc` expects an EU-jurisdiction bucket
   named `eb-feed`. If you pick another name or jurisdiction, update
   `r2_buckets` in `wrangler.jsonc` to match.

   ```sh
   vp exec wrangler r2 bucket create eb-feed --jurisdiction eu
   ```

3. **Deploy and run it once.** The workflow then runs nightly at 03:00 UTC.

   ```sh
   vpr deploy                                   # vp build && wrangler deploy
   vp exec wrangler workflows trigger eb-feed   # publish now
   ```

   To deploy on every push instead, connect the repo under the Worker's
   **Settings → Builds** with root directory `/workers/eb-feed`, deploy command
   `pnpm exec wrangler deploy` (`npx` fails: the package pins pnpm) and build
   watch path `workers/eb-feed/*` (watch paths are relative to the repo root).

4. **Serve the bucket.** Connect a custom domain (the zone ID is on the domain's
   Overview page in the dashboard) and allow cross-origin `GET`s so the
   extension can fetch the files:

   ```sh
   vp exec wrangler r2 bucket domain add eb-feed --jurisdiction eu \
     --domain feed.example.com --zone-id <your zone id>

   echo '{"rules":[{"allowed":{"origins":["*"],"methods":["GET"]}}]}' > cors.json
   vp exec wrangler r2 bucket cors set eb-feed --jurisdiction eu --file cors.json
   ```

   Then, in the dashboard, add a Cache Rule for the zone (Caching → Cache Rules)
   matching `Hostname equals feed.example.com` with **Eligible for cache**.
   Check it works: `curl -I https://feed.example.com/v2.json`.

5. **Point the app at it.** The feed host isn't committed; the build injects it
   from the `FEED_HOST` build setting into the extension's `feed.js`. Set it in
   the git-ignored `EuroBonus Finder/Config/Build.local.xcconfig`, then rebuild:

   ```
   FEED_HOST = feed.example.com
   ```

   On Xcode Cloud, set a `FEED_HOST` environment variable on the workflow
   instead; `ci_scripts/ci_post_clone.sh` writes the file. The build fails if
   it's missing.

## Caching

Objects are sent with `Cache-Control: public, max-age=3600`, so the edge and
clients pick up a new nightly file within an hour — no cache purge needed.

After a manual `workflows trigger`, the edge can keep the previous file for up
to an hour. To serve the new one immediately, purge the URLs in the Cloudflare
dashboard (the feed's zone → Caching → Configuration → Custom Purge) or via the
[purge API](https://developers.cloudflare.com/api/resources/cache/methods/purge/)
with a token that has Zone → Cache Purge. Installed extensions also keep their
own copy for up to an hour.
