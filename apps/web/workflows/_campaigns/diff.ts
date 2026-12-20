// Compares the Campaigns in the table with the Campaigns built from Upstream.
import type { Campaign } from '@schema';

function campaignKey({ market, partnerId }: Pick<Campaign, 'market' | 'partnerId'>) {
  return `${market}:${partnerId}`;
}

/** A Campaign as text, with a fixed field order, so two Campaigns compare by value. */
function serialize(campaign: Campaign) {
  return JSON.stringify([
    campaign.name,
    campaign.url,
    campaign.kind,
    campaign.basePoints,
    campaign.bonusPoints,
    campaign.bonusEndsOn,
    campaign.domains.map((domain) => [domain.domain, domain.path ?? null]),
    campaign.tracksByCookie,
  ]);
}

export function diffCampaigns(current: Campaign[], next: Campaign[]) {
  const currentValues = new Map(
    current.map((campaign) => [campaignKey(campaign), serialize(campaign)]),
  );
  const nextKeys = new Set(next.map(campaignKey));
  return {
    /** New Campaigns and Campaigns with a changed value. */
    upsert: next.filter(
      (campaign) => currentValues.get(campaignKey(campaign)) !== serialize(campaign),
    ),
    /** Campaigns that Upstream no longer has. */
    remove: current
      .filter((campaign) => !nextKeys.has(campaignKey(campaign)))
      .map(({ partnerId, market }) => ({ partnerId, market })),
  };
}

export type Diff = ReturnType<typeof diffCampaigns>;
