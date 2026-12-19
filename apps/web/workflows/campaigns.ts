// The Campaigns workflow: reads the Upstream lists of every Market and makes
// the `campaigns` table match them. Its record is its logs and the instance
// on Cloudflare; there is no table of Runs.
import { type Campaign, campaigns, Market } from '@schema';
import { NonRetryableError } from 'cloudflare:workflows';
import { and, db, eq, inArray, sql } from 'void/db';
import { logger } from 'void/log';
import { defineWorkflow } from 'void/workflows';
import { z } from 'zod';
import { buildCampaigns, type Sources } from './_campaigns/build';
import { diffCampaigns } from './_campaigns/diff';
import { stopReason, summarize } from './_campaigns/guard';
import { fetchSource } from './_campaigns/upstream';

// D1 allows 100 bound parameters per statement. A row binds 9.
const ROWS_PER_UPSERT = 11;
const STATEMENTS_PER_STEP = 40;

function chunk<T>(items: T[], size: number): T[][] {
  const chunks = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

export default defineWorkflow({
  params: z.object({
    /** The Markets to write. Every Market is always fetched: a row holds Domains from the other Markets' lists. */
    markets: z.array(Market).default(Market.options),
    /** Work out the changes and write nothing. */
    dryRun: z.boolean().default(false),
  }),
  async run({ payload: { markets, dryRun }, instanceId }, step) {
    const log = logger.child({ component: 'workflow.campaigns', instanceId });

    const sources = {} as Sources;
    for (const market of Market.options) {
      sources[market] = await step.do(
        `fetch ${market}`,
        { retries: { limit: 3, delay: '10 seconds', backoff: 'exponential' }, timeout: '1 minute' },
        async () => {
          const source = await fetchSource(market);
          log.info('market.fetched', {
            market,
            shops: source.shops.length,
            listed: Object.keys(source.list).length,
          });
          return source;
        },
      );
    }

    const diff = await step.do('diff', async () => {
      const today = new Date().toISOString().slice(0, 10);
      const { rows, gaps } = buildCampaigns(sources, today);
      const current = await db.select().from(campaigns).where(inArray(campaigns.market, markets));
      const diff = diffCampaigns(
        current,
        rows.filter((row) => markets.includes(row.market)),
      );

      const summary = summarize(sources, gaps, current, diff);
      log.info('diff.built', { today, dryRun, summary });
      for (const market of summary) {
        const reason = stopReason(market);
        if (!reason) continue;
        log.warn('guard.stopped', { ...market, reason });
        throw new NonRetryableError(`Guard: ${reason}`);
      }
      return diff;
    });

    if (!dryRun) {
      const writes = [
        ...chunk(diff.upsert, ROWS_PER_UPSERT).map(upsertCampaigns),
        ...diff.remove.map(({ partnerId, market }) =>
          db
            .delete(campaigns)
            .where(and(eq(campaigns.partnerId, partnerId), eq(campaigns.market, market))),
        ),
      ];
      // Upserts and deletes by key: a retried step is safe.
      for (const [i, [first, ...rest]] of chunk(writes, STATEMENTS_PER_STEP).entries()) {
        if (first) await step.do(`apply ${i + 1}`, () => db.batch([first, ...rest]).then(() => {}));
      }
    }

    const result = { dryRun, upsert: diff.upsert.length, remove: diff.remove.length };
    log.info('run.finished', result);
    return result;
  },
});

function upsertCampaigns(rows: Campaign[]) {
  return db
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
}
