// The Campaigns workflow: reads the Upstream lists of every Market and makes
// the `campaigns` table match them. Its record is its logs and the instance
// on Cloudflare; there is no table of Runs.
import { type Campaign, campaigns, Market } from "@schema";
import { NonRetryableError } from "cloudflare:workflows";
import { and, db, eq, inArray, sql } from "void/db";
import { logger } from "void/log";
import { defineWorkflow } from "void/workflows";
import { z } from "zod";
import { buildCampaigns, type Sources } from "./_campaigns/build";
import { diffCampaigns } from "./_campaigns/diff";
import { fetchSource, UpstreamFormatError } from "./_campaigns/upstream";

// D1 allows 100 bound parameters per statement. A row binds 10.
const ROWS_PER_UPSERT = 9;
const IDS_PER_DELETE = 90;
const STATEMENTS_PER_STEP = 40;

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

const upsert = (rows: Campaign[]) =>
  db
    .insert(campaigns)
    .values(rows)
    .onConflictDoUpdate({
      target: [campaigns.partnerId, campaigns.market],
      set: {
        name: sql`excluded.name`,
        url: sql`excluded.url`,
        kind: sql`excluded.kind`,
        basePoints: sql`excluded.base_points`,
        bonusPoints: sql`excluded.bonus_points`,
        bonusEndsOn: sql`excluded.bonus_ends_on`,
        domains: sql`excluded.domains`,
      },
    });

const remove = (market: Market, partnerIds: string[]) =>
  db
    .delete(campaigns)
    .where(and(eq(campaigns.market, market), inArray(campaigns.partnerId, partnerIds)));

export default defineWorkflow({
  params: z.object({
    /** The Markets to write. Every Market is always fetched: a row holds Domains from the other Markets' lists. */
    markets: z.array(Market).default(Market.options),
    /** Work out the changes and write nothing. */
    dryRun: z.boolean().default(false),
  }),
  async run({ payload, instanceId }, step) {
    const log = logger.child({ component: "workflow.campaigns", instanceId });
    const { markets, dryRun } = payload;
    log.info("run.started", { markets, dryRun });

    try {
      // 1. fetch: one step per Market, with retries.
      const sources = {} as Sources;
      for (const market of Market.options) {
        sources[market] = await step.do(
          `fetch ${market}`,
          {
            retries: { limit: 3, delay: "10 seconds", backoff: "exponential" },
            timeout: "1 minute",
          },
          async () => {
            try {
              const source = await fetchSource(market);
              log.info("market.fetched", {
                market,
                shops: source.shops.length,
                domains: Object.keys(source.list).length,
              });
              return source;
            } catch (error) {
              if (!(error instanceof UpstreamFormatError)) throw error;
              logger.error("upstream.invalid", {
                component: "upstream",
                instanceId,
                market,
                url: error.url,
                issues: error.issues.slice(0, 20),
              });
              throw new NonRetryableError(error.message);
            }
          },
        );
      }

      // 2. diff: build the rows, read the current rows, compare.
      const diff = await step.do("diff", async () => {
        const today = new Date().toISOString().slice(0, 10);
        const { rows, gaps } = buildCampaigns(sources, today);
        const wanted = rows.filter((row) => markets.includes(row.market));
        const current = (await db.select().from(campaigns)).filter((row) =>
          markets.includes(row.market),
        );
        const { upsert, remove } = diffCampaigns(current, wanted);
        const count = (items: { market: Market }[], market: Market) =>
          items.filter((item) => item.market === market).length;
        const countsOf = (market: Market) => ({
          shops: sources[market].shops.length,
          listed: Object.keys(sources[market].list).length,
          current: count(current, market),
          upsert: count(upsert, market),
          remove: count(remove, market),
          noDomain: gaps[market].noDomain.length,
          missingShop: gaps[market].missingShop,
        });
        const counts: Record<Market, ReturnType<typeof countsOf>> = {
          se: countsOf("se"),
          no: countsOf("no"),
          dk: countsOf("dk"),
          fi: countsOf("fi"),
        };
        log.info("diff.built", {
          today,
          counts,
          noDomain: Object.fromEntries(Market.options.map((m) => [m, gaps[m].noDomain])),
        });
        return { counts, upsert, remove };
      });

      // 3. guard: stop before a write when Upstream looks wrong.
      for (const market of Market.options) {
        const { shops, listed, noDomain, current, remove: wouldDelete } = diff.counts[market];
        const reason =
          shops === 0
            ? `Market ${market} has no shops.`
            : listed === 0 || noDomain * 2 > shops
              ? `${noDomain} of ${shops} shops of Market ${market} have no Domain.`
              : markets.includes(market) && wouldDelete * 2 > current
                ? `${wouldDelete} of ${current} Campaigns of Market ${market} would be deleted.`
                : null;
        if (reason) {
          log.warn("guard.stopped", {
            market,
            shops,
            listed,
            noDomain,
            wouldDelete,
            total: current,
          });
          throw new NonRetryableError(`Guard: ${reason}`);
        }
      }

      // 4. apply: upserts, then deletes. A retried step is safe.
      const result = {
        dryRun,
        counts: diff.counts,
        upserted: dryRun ? 0 : diff.upsert.length,
        deleted: dryRun ? 0 : diff.remove.length,
      };
      if (!dryRun) {
        const statements = [
          ...chunk(diff.upsert, ROWS_PER_UPSERT).map(upsert),
          ...Market.options.flatMap((market) =>
            chunk(
              diff.remove.filter((key) => key.market === market).map((key) => key.partnerId),
              IDS_PER_DELETE,
            ).map((ids) => remove(market, ids)),
          ),
        ];
        const batches = chunk(statements, STATEMENTS_PER_STEP);
        for (const [i, batch] of batches.entries()) {
          await step.do(`apply ${i + 1} of ${batches.length}`, async () => {
            const [first, ...rest] = batch;
            if (first) await db.batch([first, ...rest]);
          });
        }
      }

      log.info("run.finished", result);
      return result;
    } catch (error) {
      log.error("run.failed", { error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  },
});
