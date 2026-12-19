// Builds the Campaign rows from the Upstream lists of every Market. Pure.
import { type Campaign, type Domain, Market } from "@schema";
import { MANUAL_DOMAINS } from "./manual-domains";
import { type DomainList, type Shop, type Source, UPSTREAM } from "./upstream";

export type Sources = Record<Market, Source>;

export interface BuildResult {
  rows: Campaign[];
  /** Per Market: shops without a Domain, and list entries whose shop id is not in the shop list. */
  gaps: Record<Market, { noDomain: string[]; missingShop: number }>;
}

/** "2026-09-20" or "20.09.2026" → "2026-09-20". */
export function isoDate(value: string | null): string | null {
  if (!value) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const eu = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
  return eu ? `${eu[3]}-${eu[2]}-${eu[1]}` : null;
}

/** "WWW.Outnorth.com/dk/" → { domain: "outnorth.com", path: "/dk" }. The path keeps its case. */
export function toDomain(raw: string): Domain | null {
  const [hostPart = "", ...segments] = raw.trim().split("/");
  const domain = hostPart
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/\.$/, "");
  if (!domain) return null;
  const path = `/${segments.join("/")}`.replace(/\/+$/, "");
  return path ? { domain, path } : { domain };
}

interface Listed {
  /** Shop id → its Domains in this Market's own list. */
  byShop: Map<string, Domain[]>;
  /** Host → the shop ids this Market's own list gives it to. */
  owners: Map<string, Set<string>>;
}

function readList(list: DomainList): Listed {
  const byShop = new Map<string, Domain[]>();
  const owners = new Map<string, Set<string>>();
  for (const [raw, shopId] of Object.entries(list)) {
    const entry = toDomain(raw);
    if (!entry) continue;
    byShop.set(shopId, [...(byShop.get(shopId) ?? []), entry]);
    owners.set(entry.domain, (owners.get(entry.domain) ?? new Set()).add(shopId));
  }
  return { byShop, owners };
}

const key = (d: Domain) => `${d.domain}${d.path ?? ""}`;
const byKey = (a: Domain, b: Domain) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);

function toRow(market: Market, shop: Shop, domains: Domain[], today: string): Campaign {
  const bonusEndsOn = isoDate(shop.campaign_ends_date);
  // A Bonus runs when upstream flags it, it has points, and its last day has not passed.
  const bonus =
    shop.has_campaign && !!shop.points_campaign && (bonusEndsOn === null || bonusEndsOn >= today);
  return {
    partnerId: shop.uuid,
    market,
    name: shop.name,
    url: `https://onlineshopping.flysas.com/${UPSTREAM[market].shopPath}/${shop.slug}/${shop.uuid}`,
    logoUrl: shop.logo,
    kind: shop.commission_type === "fixed" ? "fixed" : "variable",
    basePoints: shop.points,
    bonusPoints: bonus ? shop.points_campaign : null,
    bonusEndsOn: bonus ? bonusEndsOn : null,
    domains,
  };
}

/**
 * One row per shop per Market. `domains` of a row, in this order:
 * 1. each address the Market's own list gives for the shop, path kept;
 * 2. the Manual domains of the shop, host only;
 * 3. each host another Market's list gives for the same shop id, host only.
 * A host that the Market's own list (or, for 3, a Manual domain) gives to a
 * different shop is not added by 2 and 3.
 *
 * @param today 'YYYY-MM-DD' (UTC). A Bonus that ended before it is left out.
 */
export function buildCampaigns(sources: Sources, today: string): BuildResult {
  const markets = Market.options;
  const listed = Object.fromEntries(markets.map((m) => [m, readList(sources[m].list)])) as Record<
    Market,
    Listed
  >;
  const rows: Campaign[] = [];
  const gaps = {} as BuildResult["gaps"];

  for (const market of markets) {
    const { byShop, owners } = listed[market];
    const shops = sources[market].shops;
    const known = new Set(shops.map((s) => s.uuid));

    // Hosts this Market claims: its own list, then its Manual domains.
    const claimed = new Map([...owners].map(([host, ids]) => [host, new Set(ids)]));
    const manual = new Map<string, string[]>();
    for (const shop of shops) {
      for (const raw of MANUAL_DOMAINS[market][shop.slug] ?? []) {
        const host = toDomain(raw)?.domain;
        const ids = host ? owners.get(host) : undefined;
        if (!host || (ids && !(ids.size === 1 && ids.has(shop.uuid)))) continue;
        manual.set(shop.uuid, [...(manual.get(shop.uuid) ?? []), host]);
        claimed.set(host, (claimed.get(host) ?? new Set()).add(shop.uuid));
      }
    }

    const noDomain: string[] = [];
    for (const shop of shops) {
      const seen = new Set<string>();
      const domains: Domain[] = [];
      const add = (entries: Domain[]) => {
        for (const entry of entries) {
          if (seen.has(key(entry))) continue;
          seen.add(key(entry));
          domains.push(entry);
        }
      };

      add([...(byShop.get(shop.uuid) ?? [])].sort(byKey));
      add((manual.get(shop.uuid) ?? []).map((domain) => ({ domain })));
      const elsewhere = markets
        .filter((other) => other !== market)
        .flatMap((other) => listed[other].byShop.get(shop.uuid) ?? [])
        .map(({ domain }) => ({ domain }))
        .filter(({ domain }) => {
          const ids = claimed.get(domain);
          return !ids || (ids.size === 1 && ids.has(shop.uuid));
        });
      add(elsewhere.sort(byKey));

      if (!domains.length) noDomain.push(shop.slug);
      rows.push(toRow(market, shop, domains, today));
    }

    const missingShop = [...byShop.keys()].filter((id) => !known.has(id)).length;
    gaps[market] = { noDomain, missingShop };
  }
  return { rows, gaps };
}
