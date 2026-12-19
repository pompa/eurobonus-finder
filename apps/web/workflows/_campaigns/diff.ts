// Compares the rows in the database with the rows built from Upstream. Pure.
import type { Campaign, Market } from '@schema';

export interface CampaignKey {
  partnerId: string;
  market: Market;
}

export interface Diff {
  /** New rows and rows with a changed value. */
  upsert: Campaign[];
  /** Rows that Upstream no longer has. */
  remove: CampaignKey[];
}

const rowKey = (row: CampaignKey) => `${row.market}:${row.partnerId}`;

/** A row as text, with a fixed field order, so two rows compare by value. */
const serialize = (row: Campaign) =>
  JSON.stringify([
    row.name,
    row.url,
    row.kind,
    row.basePoints,
    row.bonusPoints,
    row.bonusEndsOn,
    row.domains.map((d) => [d.domain, d.path ?? null]),
  ]);

export function diffCampaigns(current: Campaign[], next: Campaign[]): Diff {
  const before = new Map(current.map((row) => [rowKey(row), serialize(row)]));
  const after = new Set(next.map(rowKey));
  return {
    upsert: next.filter((row) => before.get(rowKey(row)) !== serialize(row)),
    remove: current
      .filter((row) => !after.has(rowKey(row)))
      .map(({ partnerId, market }) => ({ partnerId, market })),
  };
}
