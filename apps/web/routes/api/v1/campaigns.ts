// GET /api/v1/campaigns. The path names the collection; query parameters are filters.
import { today } from '@eb/utils/format';
import { campaigns, Market } from '@schema';
import { defineHandler } from 'void';
import { and, asc, db, eq, gte, isNotNull, isNull, lt, or, sql } from 'void/db';
import { z } from 'zod';

const query = z.object({
  market: Market.optional(),
  /** A host. `www.` and letter case do not matter. */
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .transform((host) => host.replace(/^www\./, ''))
    .optional(),
  /** A Partner id. */
  partner: z.string().optional(),
  /** `true`: only Campaigns with a running Bonus. `false`: only those without one. */
  bonus: z.stringbool().optional(),
});

export const GET = defineHandler.withValidator({ query })(async (_c, { query }) => {
  const date = today();
  const filters = [];
  if (query.market) filters.push(eq(campaigns.market, query.market));
  if (query.partner) filters.push(eq(campaigns.partnerId, query.partner));
  if (query.domain) {
    filters.push(
      sql`exists (select 1 from json_each(${campaigns.domains}) where json_extract(value, '$.domain') = ${query.domain})`,
    );
  }
  if (query.bonus === true) {
    filters.push(
      isNotNull(campaigns.bonusPoints),
      or(isNull(campaigns.bonusEndsOn), gte(campaigns.bonusEndsOn, date)),
    );
  }
  if (query.bonus === false) {
    filters.push(or(isNull(campaigns.bonusPoints), lt(campaigns.bonusEndsOn, date)));
  }

  const rows = await db
    .select()
    .from(campaigns)
    .where(and(...filters))
    .orderBy(sql`${campaigns.name} collate nocase`, asc(campaigns.market));

  return {
    // A Bonus whose last day has passed is not shown; the next Run clears it.
    campaigns: rows.map((campaign) =>
      campaign.bonusEndsOn && campaign.bonusEndsOn < date
        ? { ...campaign, bonusPoints: null, bonusEndsOn: null }
        : campaign,
    ),
  };
});

// A preflight request needs a handler, or the CORS middleware does not run.
export const OPTIONS = defineHandler(() => new Response(null, { status: 204 }));
