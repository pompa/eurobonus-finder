import { today } from '@eb/utils/format';
import { msg } from '@lingui/core/macro';
import { campaigns, Market } from '@schema';
import { defineHandler, defineHead, type InferProps } from 'void';
import { db, eq, sql } from 'void/db';
import { pageHead } from '../../../src/head';
import type { Locale } from '../../../src/i18n';

// The Market a Locale shows first. `?market=` picks another.
const defaultMarkets: Record<Locale, Market> = { en: 'se', sv: 'se', nb: 'no', da: 'dk', fi: 'fi' };

function requestedMarket(query: string | undefined, locale: Locale) {
  const requested = Market.safeParse(query);
  return requested.success ? requested.data : defaultMarkets[locale];
}

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const market = requestedMarket(c.req.query('market'), c.get('shared').locale);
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
  return { market, markets: Market.options, partners, date: today() };
});

export const head = defineHead((c) => {
  // The address of the list of a Market that is not the default of the page's language.
  const { locale, language } = c.get('shared');
  const market = requestedMarket(c.req.query('market'), locale);
  const isDefault = market === defaultMarkets[language];
  return pageHead(
    c,
    msg`EuroBonus partners`,
    msg`Every shop that gives EuroBonus points through SAS Online Shopping, with its points.`,
    isDefault ? '' : `?market=${market}`,
  );
});
