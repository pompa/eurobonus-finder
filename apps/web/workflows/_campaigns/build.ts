// Builds the Campaigns of every Market from the Upstream lists.
import { type Campaign, type Domain, Market } from '@schema';
import { manualDomains } from './manual-domains';
import { type Shop, type Upstream, upstreamLocales } from './upstream';

export type Upstreams = Record<Market, Upstream>;

// Shops, by slug, that track a purchase on their own side: their site sets no affiliate cookie.
// Upstream does not say which; checked by hand in December 2026.
const shopsWithoutAffiliateCookie = new Set(['amazon']);

/** 'WWW.Outnorth.com/dk/' → { domain: 'outnorth.com', path: '/dk' }. The path keeps its case. */
function parseDomain(address: string): Domain | null {
  const url = URL.parse(`https://${address.trim().replace(/^https?:\/\//i, '')}`);
  const domain = url?.hostname.replace(/^www\./, '').replace(/\.$/, '');
  if (!url || !domain) return null;
  const path = url.pathname.replace(/\/+$/, '');
  return path ? { domain, path } : { domain };
}

/** A Market's domain list, by shop and by host. */
function indexDomainList(domainList: Upstream['domainList']) {
  const domainsByShopId = new Map<string, Domain[]>();
  const shopIdsByHost = new Map<string, Set<string>>();
  for (const [address, shopId] of Object.entries(domainList)) {
    const domain = parseDomain(address);
    if (!domain) continue;
    domainsByShopId.set(shopId, [...(domainsByShopId.get(shopId) ?? []), domain]);
    shopIdsByHost.set(domain.domain, (shopIdsByHost.get(domain.domain) ?? new Set()).add(shopId));
  }
  return { domainsByShopId, shopIdsByHost };
}

function domainKey(domain: Domain) {
  return `${domain.domain}${domain.path ?? ''}`;
}

function sortDomains(domains: Domain[]) {
  return [...domains].sort((a, b) => domainKey(a).localeCompare(domainKey(b), 'en'));
}

/** True when no other shop has the host. */
function isHostFree(shopIdsByHost: Map<string, Set<string>>, host: string, shopId: string) {
  const shopIds = shopIdsByHost.get(host);
  return !shopIds || (shopIds.size === 1 && shopIds.has(shopId));
}

function buildCampaign(market: Market, shop: Shop, domains: Domain[], today: string): Campaign {
  const endsOn = shop.campaign_ends_date;
  // A Bonus runs when Upstream flags it, it has points, and its last day has not passed.
  const hasBonus =
    shop.has_campaign && !!shop.points_campaign && (endsOn === null || endsOn >= today);
  return {
    partnerId: shop.uuid,
    market,
    name: shop.name,
    url: `https://onlineshopping.flysas.com/${upstreamLocales[market].shopPath}/${shop.slug}/${shop.uuid}`,
    kind: shop.commission_type === 'fixed' ? 'fixed' : 'variable',
    basePoints: shop.points,
    bonusPoints: hasBonus ? shop.points_campaign : null,
    bonusEndsOn: hasBonus ? endsOn : null,
    domains,
    tracksByCookie: !shopsWithoutAffiliateCookie.has(shop.slug),
  };
}

/**
 * One Campaign per shop per Market. Its Domains, in this order:
 * 1. each address the Market's own list gives for the shop, path kept;
 * 2. the Manual domains of the shop, host only;
 * 3. each host another Market's list gives for the same shop, host only.
 * 2 and 3 skip a host that this Market gives to another shop.
 *
 * @param today 'YYYY-MM-DD' (UTC). A Bonus that ended before it is left out.
 */
export function buildCampaigns(upstreams: Upstreams, today: string) {
  const domainIndexes = {} as Record<Market, ReturnType<typeof indexDomainList>>;
  for (const market of Market.options) {
    domainIndexes[market] = indexDomainList(upstreams[market].domainList);
  }

  const campaigns: Campaign[] = [];
  const shopsWithoutDomain = {} as Record<Market, string[]>;

  for (const market of Market.options) {
    const { shops } = upstreams[market];
    const { domainsByShopId } = domainIndexes[market];
    // Hosts this Market gives to a shop: its own list, then its Manual domains.
    const shopIdsByHost = new Map(
      [...domainIndexes[market].shopIdsByHost].map(([host, shopIds]) => [host, new Set(shopIds)]),
    );

    const manualHostsByShopId = new Map<string, string[]>();
    for (const shop of shops) {
      // `Object.hasOwn`: a slug such as 'constructor' must not read an inherited property.
      if (!Object.hasOwn(manualDomains[market], shop.slug)) continue;
      const hosts = manualDomains[market][shop.slug]!.filter((host) =>
        isHostFree(shopIdsByHost, host, shop.uuid),
      );
      manualHostsByShopId.set(shop.uuid, hosts);
      for (const host of hosts) shopIdsByHost.set(host, new Set([shop.uuid]));
    }

    shopsWithoutDomain[market] = [];
    for (const shop of shops) {
      const otherMarketHosts = Market.options
        .filter((other) => other !== market)
        .flatMap((other) => domainIndexes[other].domainsByShopId.get(shop.uuid) ?? [])
        .map((domain) => domain.domain)
        .filter((host) => isHostFree(shopIdsByHost, host, shop.uuid));

      const domains = new Map<string, Domain>();
      for (const domain of [
        ...sortDomains(domainsByShopId.get(shop.uuid) ?? []),
        ...(manualHostsByShopId.get(shop.uuid) ?? []).map((host) => ({ domain: host })),
        ...sortDomains(otherMarketHosts.map((host) => ({ domain: host }))),
      ]) {
        if (!domains.has(domainKey(domain))) domains.set(domainKey(domain), domain);
      }

      if (domains.size === 0) shopsWithoutDomain[market].push(shop.slug);
      campaigns.push(buildCampaign(market, shop, [...domains.values()], today));
    }
  }
  return { campaigns, shopsWithoutDomain };
}
