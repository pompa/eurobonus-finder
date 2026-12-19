// The Guard: reasons to stop a Run before it writes. Pure.
import { type Campaign, Market } from '@schema';
import type { BuildResult, Sources } from './build';
import type { Diff } from './diff';

export interface MarketSummary {
  market: Market;
  /** Shops and domain list entries that Upstream returned. */
  shops: number;
  listed: number;
  /** Shops that got no Domain. */
  noDomain: number;
  /** Rows in the table now, and the changes this Run would make. */
  current: number;
  upsert: number;
  remove: number;
}

export function summarize(
  sources: Sources,
  gaps: BuildResult['gaps'],
  current: Campaign[],
  diff: Diff,
): MarketSummary[] {
  return Market.options.map((market) => ({
    market,
    shops: sources[market].shops.length,
    listed: Object.keys(sources[market].list).length,
    noDomain: gaps[market].noDomain.length,
    current: current.filter((row) => row.market === market).length,
    upsert: diff.upsert.filter((row) => row.market === market).length,
    remove: diff.remove.filter((row) => row.market === market).length,
  }));
}

/** Why this Market must stop the Run, or null. */
export function stopReason({ market, shops, noDomain, current, remove }: MarketSummary) {
  if (shops === 0) return `Market ${market} has no shops.`;
  if (noDomain * 2 > shops)
    return `${noDomain} of ${shops} shops of Market ${market} have no Domain.`;
  if (remove * 2 > current)
    return `${remove} of ${current} Campaigns of Market ${market} would be deleted.`;
  return null;
}
