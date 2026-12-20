import { campaigns, Market } from '@schema';
import { msg } from '@lingui/core/macro';
import { defineHandler, defineHead } from 'void';
import type { InferProps } from 'void';
import { db, eq, sql } from 'void/db';
import { pageHead } from '../../../src/head';
import type { Locale } from '../../../src/i18n';

// The Market a Locale shows first. `?market=` picks another.
const defaultMarket: Record<Locale, Market> = { en: 'se', sv: 'se', nb: 'no', da: 'dk', fi: 'fi' };

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const asked = Market.safeParse(c.req.query('market'));
  const market = asked.success ? asked.data : defaultMarket[c.get('shared').locale];
  const partners = await db
    .select({
      partnerId: campaigns.partnerId,
      name: campaigns.name,
      url: campaigns.url,
      kind: campaigns.kind,
      basePoints: campaigns.basePoints,
      bonusPoints: campaigns.bonusPoints,
      bonusEndsOn: campaigns.bonusEndsOn,
    })
    .from(campaigns)
    .where(eq(campaigns.market, market))
    .orderBy(sql`${campaigns.name} collate nocase`);
  return {
    market,
    markets: Market.options,
    partners,
    today: new Date().toISOString().slice(0, 10),
  };
});

export const head = defineHead((c) =>
  pageHead(
    c,
    msg`EuroBonus partners`,
    msg`Every shop that gives EuroBonus points through SAS Online Shopping, with its points.`,
  ),
);
