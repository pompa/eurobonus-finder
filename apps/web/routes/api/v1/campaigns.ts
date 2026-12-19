// GET /api/v1/campaigns. The path names the collection; query parameters are filters.
import { type Campaign, campaigns, Market } from "@schema";
import { defineHandler } from "void";
import { and, asc, db, eq, gte, isNotNull, isNull, lt, or, sql } from "void/db";
import { z } from "zod";

const query = z.object({
  market: Market.optional(),
  /** A host. `www.` and letter case do not matter. */
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .transform((host) => host.replace(/^www\./, ""))
    .optional(),
  /** A Partner id. */
  partner: z.string().optional(),
  /** `true`: only Campaigns with a running Bonus. `false`: only those without one. */
  bonus: z.stringbool().optional(),
});

export const GET = defineHandler.withValidator({ query })(async (_c, { query }) => {
  const today = new Date().toISOString().slice(0, 10);
  const running = and(
    isNotNull(campaigns.bonusPoints),
    or(isNull(campaigns.bonusEndsOn), gte(campaigns.bonusEndsOn, today)),
  );
  const ended = or(isNull(campaigns.bonusPoints), lt(campaigns.bonusEndsOn, today));

  const rows = await db
    .select()
    .from(campaigns)
    .where(
      and(
        query.market && eq(campaigns.market, query.market),
        query.partner ? eq(campaigns.partnerId, query.partner) : undefined,
        query.domain
          ? sql`exists (select 1 from json_each(${campaigns.domains}) where json_extract(value, '$.domain') = ${query.domain})`
          : undefined,
        query.bonus === undefined ? undefined : query.bonus ? running : ended,
      ),
    )
    .orderBy(sql`${campaigns.name} collate nocase`, asc(campaigns.market));

  // A Bonus whose last day has passed is not shown; the next Run clears it.
  const list: Campaign[] = rows.map((row) =>
    row.bonusEndsOn && row.bonusEndsOn < today
      ? { ...row, bonusPoints: null, bonusEndsOn: null }
      : row,
  );
  return { campaigns: list };
});
