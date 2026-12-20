// The Campaigns workflow: reads the Upstream lists of every Market and makes
// the `campaigns` table match them. Its record is its logs and the instance
// on Cloudflare; there is no table of Runs.
import { today } from '@eb/utils/format';
import { type Campaign, campaigns, Market } from '@schema';
import { NonRetryableError } from 'cloudflare:workflows';
import { and, db, eq, inArray, sql } from 'void/db';
import { logger } from 'void/log';
import { defineWorkflow } from 'void/workflows';
import { z } from 'zod';
import { buildCampaigns, type Upstreams } from './_campaigns/build';
import { diffCampaigns } from './_campaigns/diff';
import { stopReason, summarize } from './_campaigns/guard';
import { fetchUpstream } from './_campaigns/upstream';

// D1 allows 100 bound parameters per statement. A Campaign binds 10.
const campaignsPerUpsert = 10;
const statementsPerStep = 40;

export default defineWorkflow({
  params: z.object({
    /** The Markets to write. Every Market is always fetched: a Campaign holds Domains from the other Markets' lists. */
    markets: z.array(Market).default(Market.options),
    /** Work out the changes and write nothing. */
    dryRun: z.boolean().default(false),
  }),
  async run({ payload: { markets, dryRun }, instanceId }, step) {
    const log = logger.child({ component: 'workflow.campaigns', instanceId });

    const upstreams = {} as Upstreams;
    for (const market of Market.options) {
      upstreams[market] = await step.do(
        `fetch ${market}`,
        { retries: { limit: 3, delay: '10 seconds', backoff: 'exponential' }, timeout: '1 minute' },
        () => fetchUpstream(market),
      );
    }

    const diff = await step.do('diff', async () => {
      const built = buildCampaigns(upstreams, today());
      const current = await db.select().from(campaigns).where(inArray(campaigns.market, markets));
      const next = built.campaigns.filter((campaign) => markets.includes(campaign.market));
      const diff = diffCampaigns(current, next);

      const summaries = summarize(upstreams, built.shopsWithoutDomain, current, diff);
      log.info('diff.built', { dryRun, summaries });
      for (const summary of summaries) {
        const reason = stopReason(summary);
        if (!reason) continue;
        log.warn('guard.stopped', { ...summary, reason });
        throw new NonRetryableError(`Guard: ${reason}`);
      }
      return diff;
    });

    if (!dryRun) {
      const statements = [
        ...chunk(diff.upsert, campaignsPerUpsert).map(upsertCampaigns),
        ...diff.remove.map(deleteCampaign),
      ];
      // Upserts and deletes by key: a retried step is safe.
      for (const [index, [first, ...rest]] of chunk(statements, statementsPerStep).entries()) {
        if (!first) continue;
        await step.do(`apply ${index + 1}`, async () => {
          await db.batch([first, ...rest]);
        });
      }
    }

    const result = { dryRun, upserted: diff.upsert.length, removed: diff.remove.length };
    log.info('run.finished', result);
    return result;
  },
});

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    chunks.push(items.slice(start, start + size));
  }
  return chunks;
}

function upsertCampaigns(values: Campaign[]) {
  return db
    .insert(campaigns)
    .values(values)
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
        tracksByCookie: sql`excluded.tracks_by_cookie`,
      },
    });
}

function deleteCampaign({ partnerId, market }: Pick<Campaign, 'partnerId' | 'market'>) {
  return db
    .delete(campaigns)
    .where(and(eq(campaigns.partnerId, partnerId), eq(campaigns.market, market)));
}
