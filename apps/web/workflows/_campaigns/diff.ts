// Compares the rows in the database with the rows built from Upstream. Pure.
import type { Campaign, Market } from "@schema";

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

const id = (row: CampaignKey) => `${row.market}:${row.partnerId}`;

/** A row as text, with a fixed field order, so two rows compare by value. */
const valueOf = (row: Campaign) =>
  JSON.stringify([
    row.name,
    row.url,
    row.logoUrl,
    row.kind,
    row.basePoints,
    row.bonusPoints,
    row.bonusEndsOn,
    row.domains.map((d) => [d.domain, d.path ?? null]),
  ]);

export function diffCampaigns(current: Campaign[], next: Campaign[]): Diff {
  const before = new Map(current.map((row) => [id(row), valueOf(row)]));
  const after = new Set(next.map(id));
  return {
    upsert: next.filter((row) => before.get(id(row)) !== valueOf(row)),
    remove: current
      .filter((row) => !after.has(id(row)))
      .map(({ partnerId, market }) => ({ partnerId, market })),
  };
}
