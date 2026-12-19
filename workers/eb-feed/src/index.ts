import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { MARKETS, buildFeed, contentHash, toV1, type Market } from "./normalize.ts";
import { fetchAllSources } from "./upstream.ts";

const log = (msg: object) => console.log(JSON.stringify(msg));

const RETRY = {
  retries: { limit: 3, delay: "30 seconds", backoff: "exponential" },
  timeout: "2 minutes",
} as const;

// Edge and clients revalidate hourly; with a nightly job that's at most 1h stale,
// so no purge (and no API token) is needed.
const CACHE_CONTROL = "public, max-age=3600";

/** Refuse to publish a file that shrinks more than this vs the live one. */
const MAX_DROP = 0.5;

export class FeedWorkflow extends WorkflowEntrypoint<Env> {
  async run(_event: WorkflowEvent<unknown>, step: WorkflowStep) {
    // One step: every file comes from the same upstream snapshot, and a retry
    // only rewrites files whose content changed. If any market's upstream
    // fails, nothing is published and the live files stay.
    await step.do("publish", RETRY, async () => {
      const feed = buildFeed(await fetchAllSources(), new Date().toISOString(), log);
      await this.publish("v2.json", feed, Object.keys(feed.partners).length);
      // v1, for extension versions released before v2.
      for (const market of Object.keys(MARKETS) as Market[]) {
        const v1 = toV1(feed, market);
        await this.publish(`${market}.json`, v1, Object.keys(v1.data).length);
      }
    });
  }

  private async publish(key: string, feed: Parameters<typeof contentHash>[0], count: number) {
    const sha256 = await contentHash(feed);
    const head = await this.env.FEED_BUCKET.head(key);
    const live = head && {
      sha256: head.customMetadata?.sha256 ?? "",
      count: Number(head.customMetadata?.count ?? 0),
    };
    if (live?.sha256 === sha256) return log({ event: "unchanged", key, count });
    if (count === 0 || (live && count < live.count * (1 - MAX_DROP))) {
      return log({ event: "guard_skipped", key, count, liveCount: live?.count ?? null });
    }
    await this.env.FEED_BUCKET.put(key, JSON.stringify(feed), {
      httpMetadata: { contentType: "application/json; charset=utf-8", cacheControl: CACHE_CONTROL },
      customMetadata: { sha256, count: String(count) },
    });
    log({ event: "published", key, count, previousCount: live?.count ?? null });
  }
}

export default {
  // ponytail: no HTTP surface; the Workflow runs on its cron schedule.
  fetch: () => new Response(null, { status: 404 }),
} satisfies ExportedHandler<Env>;
