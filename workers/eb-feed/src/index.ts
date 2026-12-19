import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { MARKETS, contentHash, normalize, type Market } from "./normalize.ts";
import {
  listedEntries,
  refreshRedirects,
  seedCache,
  targetsOf,
  type RedirectCache,
} from "./redirects.ts";
import { REDIRECT_SEED } from "./redirects.seed.ts";
import { fetchDomainList, fetchSources } from "./upstream.ts";

const log = (msg: object) => console.log(JSON.stringify(msg));

const RETRY = {
  retries: { limit: 3, delay: "30 seconds", backoff: "exponential" },
  timeout: "2 minutes",
} as const;

// Edge and clients revalidate hourly; with a nightly job that's at most 1h stale,
// so no purge (and no API token) is needed.
const CACHE_CONTROL = "public, max-age=3600";

/** Where each listed host redirects to; internal, but harmless to serve. */
const REDIRECTS_KEY = "cache/redirects.json";

/**
 * Requests spent per run on re-checking partner redirects. Kept low enough
 * that a whole run (with the 8 upstream calls) fits the Workers Free limit of
 * 50 external subrequests; the ~1,000 list entries rotate through in about a month.
 */
const REDIRECT_REQUESTS_PER_RUN = 30;

/** Refuse to publish if a market shrinks more than this vs the live file. */
const MAX_DROP = 0.5;

export class FeedWorkflow extends WorkflowEntrypoint<Env> {
  async run(_event: WorkflowEvent<unknown>, step: WorkflowStep) {
    try {
      await step.do("refresh redirects", RETRY, () => this.refreshRedirects());
    } catch (error) {
      // The feeds still publish, with the redirects known so far.
      log({ event: "redirects_failed", error: String(error) });
    }

    const failed: Market[] = [];
    for (const market of Object.keys(MARKETS) as Market[]) {
      try {
        await this.publishMarket(market, step);
      } catch (error) {
        // One market failing must not block the others.
        log({ event: "market_failed", market, error: String(error) });
        failed.push(market);
      }
    }
    if (failed.length) throw new Error(`Failed markets: ${failed.join(", ")}`);
  }

  private async loadRedirects(): Promise<RedirectCache> {
    const object = await this.env.FEED_BUCKET.get(REDIRECTS_KEY);
    return object ? await object.json<RedirectCache>() : seedCache(REDIRECT_SEED);
  }

  private async refreshRedirects() {
    const lists = await Promise.all((Object.keys(MARKETS) as Market[]).map(fetchDomainList));
    const entries = [...new Set(lists.flatMap(listedEntries))];
    const cache = await refreshRedirects(
      await this.loadRedirects(),
      entries,
      new Date().toISOString(),
      REDIRECT_REQUESTS_PER_RUN,
      fetch,
      log,
    );
    await this.env.FEED_BUCKET.put(REDIRECTS_KEY, JSON.stringify(cache), {
      httpMetadata: { contentType: "application/json; charset=utf-8" },
    });
  }

  private async publishMarket(market: Market, step: WorkflowStep) {
    const key = `${market}.json`;

    const next = await step.do(`fetch ${market}`, RETRY, async () => {
      const [{ list, shops }, redirects] = await Promise.all([
        fetchSources(market),
        this.loadRedirects(),
      ]);
      const feed = normalize(
        market,
        list,
        shops,
        new Date().toISOString(),
        log,
        targetsOf(redirects),
      );
      return {
        body: JSON.stringify(feed),
        sha256: await contentHash(feed),
        count: Object.keys(feed.data).length,
      };
    });

    const live = await step.do(`head ${market}`, RETRY, async () => {
      const head = await this.env.FEED_BUCKET.head(key);
      return head
        ? {
            sha256: head.customMetadata?.sha256 ?? "",
            count: Number(head.customMetadata?.count ?? 0),
          }
        : null;
    });

    if (live?.sha256 === next.sha256) {
      log({ event: "unchanged", market, count: next.count });
      return;
    }
    if (next.count === 0 || (live && next.count < live.count * (1 - MAX_DROP))) {
      log({ event: "guard_skipped", market, count: next.count, liveCount: live?.count ?? null });
      return;
    }

    await step.do(`publish ${market}`, RETRY, async () => {
      await this.env.FEED_BUCKET.put(key, next.body, {
        httpMetadata: {
          contentType: "application/json; charset=utf-8",
          cacheControl: CACHE_CONTROL,
        },
        customMetadata: { sha256: next.sha256, count: String(next.count) },
      });
    });

    log({ event: "published", market, count: next.count, previousCount: live?.count ?? null });
  }
}

export default {
  // ponytail: no HTTP surface; the Workflow runs on its cron schedule.
  fetch: () => new Response(null, { status: 404 }),
} satisfies ExportedHandler<Env>;
