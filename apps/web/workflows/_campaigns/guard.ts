// The Guard: reasons to stop a Run before it writes.
import { type Campaign, Market } from '@schema';
import type { Upstreams } from './build';
import type { Diff } from './diff';

/** The counts of each Market: what Upstream returned, what the table has, what the Run would change. */
export function summarize(
  upstreams: Upstreams,
  shopsWithoutDomain: Record<Market, string[]>,
  current: Campaign[],
  diff: Diff,
) {
  return Market.options.map((market) => ({
    market,
    shopCount: upstreams[market].shops.length,
    domainCount: Object.keys(upstreams[market].domainList).length,
    withoutDomainCount: shopsWithoutDomain[market].length,
    campaignCount: current.filter((campaign) => campaign.market === market).length,
    upsertCount: diff.upsert.filter((campaign) => campaign.market === market).length,
    removeCount: diff.remove.filter((campaign) => campaign.market === market).length,
  }));
}

type Summary = ReturnType<typeof summarize>[number];

/** Why this Market must stop the Run, or null. */
export function stopReason(summary: Summary) {
  const { market, shopCount, domainCount, withoutDomainCount, campaignCount, removeCount } =
    summary;
  if (shopCount === 0) return `Market ${market} has no shops.`;
  if (domainCount === 0) return `The domain list of Market ${market} is empty.`;
  if (withoutDomainCount * 2 > shopCount) {
    return `${withoutDomainCount} of ${shopCount} shops of Market ${market} have no Domain.`;
  }
  if (removeCount * 2 > campaignCount) {
    return `${removeCount} of ${campaignCount} Campaigns of Market ${market} would be deleted.`;
  }
  return null;
}
