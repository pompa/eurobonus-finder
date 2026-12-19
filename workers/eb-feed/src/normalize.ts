// Joins the upstream SAS/Loyalty Key responses of every market into the feed
// the extension reads: partners by id, and the domains that lead to them.

export const MARKETS = {
  se: { locale: "sv-SE", currency: "SEK", shopPath: "sv-SE/butiker" },
  no: { locale: "nb-NO", currency: "NOK", shopPath: "nb-NO/butikker" },
  dk: { locale: "da-DK", currency: "DKK", shopPath: "da-DK/butikker" },
  // Finland only exists upstream in English (fi-FI returns an empty list).
  fi: { locale: "en-FI", currency: "EUR", shopPath: "fi/shops" },
} as const;

export type Market = keyof typeof MARKETS;

/** `/api/browser-extension/sas/{locale}/shops`: domain (+ optional path) → shop uuid. */
export type DomainList = Record<string, string>;

/** The subset of `/api/v1/shops` fields we use. */
export interface UpstreamShop {
  uuid: string;
  name: string;
  slug: string;
  commission_type: string;
  points: number;
  points_campaign: number | null;
  has_campaign: number | boolean;
  campaign_ends_date: string | null;
}

export interface FeedEntry {
  id: string;
  name: string;
  type: "variable" | "fixed";
  points: number;
  campaign: boolean;
  campaignPoints: number | null;
  campaignEnds: string | null;
  url: string;
}

/** Feed v1, one file per market. Derived from v2 for extension versions that still read it. */
export interface Feed {
  schema: 1;
  market: Market;
  locale: string;
  currency: string;
  generatedAt: string;
  data: Record<string, FeedEntry>;
}

export type PartnerEntry = Omit<FeedEntry, "id">;

/** Feed v2: every market in one file. */
export interface FeedV2 {
  schema: 2;
  generatedAt: string;
  markets: Record<Market, { locale: string; currency: string }>;
  /** Partner id → its offer in each market it is in. The id is the same in every market. */
  partners: Record<string, Partial<Record<Market, PartnerEntry>>>;
  /** Domain key → the markets that list it, and the partner each one lists it for. */
  domains: Record<string, Partial<Record<Market, string>>>;
}

export type Sources = Record<Market, { list: DomainList; shops: UpstreamShop[] }>;

/**
 * Domains upstream's list doesn't give a shop, keyed by shop slug. Two kinds:
 * - shops in the market's shop list but missing from the domain list (SAS's own
 *   extension doesn't match them either); `no_domain` in the logs flags new gaps.
 * - shops whose listed domain only redirects to the site people shop on
 *   (cosstores.com → cos.com). Checked by hand in December 2026.
 * A listed domain always wins over an entry here.
 */
export const EXTRA_DOMAINS: Record<Market, Record<string, string[]>> = {
  se: {
    amazon: ["amazon.se"],
    electrolux: ["electrolux.se"],
    "about-you": ["aboutyou.se"],
    "atletbutiken-1": ["atletbutiken.com"],
    babyshop: ["babyshop.com"],
    cos: ["cos.com"],
    "craft-sportswear": ["craftsportswear.com"],
    ebbekids: ["ebbesweden.se"],
    "glas-scandinavia": ["glaseyewear.se"],
    "gosh-copenhagen": ["goshcopenhagen.com"],
    hairlust: ["hairlust.se"],
    "happy-green": ["glimja.com"],
    jlab: ["jlab.com"],
    "lanna-mobler": ["lannamobler.com"],
    "makeup-mekka": ["makeupmekka.se"],
    marshall: ["marshall.com"],
    swemed: ["swemed.com"],
    "under-armour": ["underarmour.se"],
    "vitaminer.nu": ["narokallan.se"],
    yogia: ["soulfactory.se"],
  },
  no: {
    electrolux: ["electrolux.no"],
    sistie: ["sistie.no"],
    albert: ["heialbert.no"],
    babyshop: ["babyshop.com"],
    cos: ["cos.com"],
    dentaworks: ["dentaworks.no"],
    karcher: ["karcher.com"],
    marshall: ["marshall.com"],
  },
  dk: {
    electrolux: ["electrolux.dk"],
    // Saxo Boghandel shares saxo.com with Saxo Premium (upstream maps it to Premium).
    "saxo-boghandel": [],
    babyshop: ["babyshop.com"],
    cos: ["cos.com"],
    "craft-sportswear": ["craftsportswear.com"],
    "gosh-copenhagen": ["gosh.dk"],
    "makeup-mekka": ["makeupmekka.dk"],
    minus: ["redefined-fashion.com"],
    only4kids: ["tigerspringer.dk"],
    outdoorstore: ["armytags.dk"],
    "skorens.dk": ["karlskicks.dk"],
    "sous-vide": ["kitchentech.dk"],
    "under-armour": ["underarmour.dk"],
  },
  fi: {
    "jd-sports-dk": ["jdsports.fi"],
    dentaworks: ["dentaworks.fi"],
    "foamroller.fi": ["compactfit.com"],
    hajuvesi: ["parfym.fi"],
    kledjut: ["kledjut.fi"],
    savanni: ["savanni.se"],
  },
};

const LOCALE_SEGMENT =
  /^(se|no|dk|fi|sv|nb|nn|nor|da|en|eu|sweden|norway|denmark|finland|[a-z]{2}[-_][a-z]{2})$/;

/** "2026-09-20" or "20.09.2026" → "2026-09-20". */
export function isoDate(value: string | null): string | null {
  if (!value) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const eu = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
  return eu ? `${eu[3]}-${eu[2]}-${eu[1]}` : null;
}

function toEntry(market: Market, shop: UpstreamShop): PartnerEntry {
  const campaign = Boolean(shop.has_campaign);
  return {
    name: shop.name,
    type: shop.commission_type === "fixed" ? "fixed" : "variable",
    points: shop.points,
    campaign,
    campaignPoints: campaign ? shop.points_campaign : null,
    campaignEnds: campaign ? isoDate(shop.campaign_ends_date) : null,
    url: `https://onlineshopping.flysas.com/${MARKETS[market].shopPath}/${shop.slug}/${shop.uuid}`,
  };
}

interface Candidate {
  host: string;
  segment: string; // first path segment, "" when none
  uuid: string;
}

/**
 * Keys are `host` or `host/firstSegment` (lowercase, no `www.`). The market
 * is already chosen by the file, so paths are dropped unless two different
 * shops share a host — then a non-locale path (bokus.com/play) keeps its own key.
 */
export function buildKeys(list: DomainList, log: (msg: object) => void = () => {}) {
  const byHost = new Map<string, Candidate[]>();
  for (const [raw, uuid] of Object.entries(list)) {
    const [hostPart = "", ...segments] = raw.trim().toLowerCase().split("/");
    const host = hostPart.replace(/^www\./, "").replace(/\.$/, "");
    if (!host) continue;
    const group = byHost.get(host) ?? [];
    group.push({ host, segment: segments.find(Boolean) ?? "", uuid });
    byHost.set(host, group);
  }

  const keys = new Map<string, string>();
  const claim = (key: string, candidates: Candidate[]) => {
    const uuids = [...new Set(candidates.map((c) => c.uuid))].sort();
    if (uuids.length > 1) log({ event: "duplicate_key", key, uuids });
    // Prefer a candidate whose path was locale-specific: it's the market's own entry.
    const preferred = candidates.find((c) => c.segment !== "") ?? candidates[0]!;
    keys.set(key, uuids.length > 1 ? preferred.uuid : uuids[0]!);
  };

  for (const [host, group] of byHost) {
    if (new Set(group.map((c) => c.uuid)).size === 1) {
      claim(host, group);
      continue;
    }
    const hostLevel = group.filter((c) => c.segment === "" || LOCALE_SEGMENT.test(c.segment));
    if (hostLevel.length) claim(host, hostLevel);
    const bySegment = Map.groupBy(
      group.filter((c) => !hostLevel.includes(c)),
      (c) => c.segment,
    );
    for (const [segment, candidates] of bySegment) claim(`${host}/${segment}`, candidates);
  }
  return keys;
}

/** A market's domain keys: its own list plus `EXTRA_DOMAINS`. */
function marketKeys(market: Market, { list, shops }: Sources[Market], log: (msg: object) => void) {
  const listed = new Set(Object.values(list));
  const extra = EXTRA_DOMAINS[market];
  const merged: DomainList = { ...list };
  for (const shop of shops) {
    const domains = extra[shop.slug];
    if (!domains && !listed.has(shop.uuid)) {
      log({ event: "no_domain", market, slug: shop.slug, uuid: shop.uuid });
    }
    for (const domain of domains ?? []) merged[domain] ??= shop.uuid;
  }
  return buildKeys(merged, log);
}

export function buildFeed(
  sources: Sources,
  generatedAt: string,
  log: (msg: object) => void = () => {},
): FeedV2 {
  const markets = Object.keys(MARKETS) as Market[];
  const domains: FeedV2["domains"] = {};
  const partners: FeedV2["partners"] = {};
  for (const market of markets) {
    const known = new Set(sources[market].shops.map((s) => s.uuid));
    for (const [key, uuid] of marketKeys(market, sources[market], log)) {
      if (known.has(uuid)) (domains[key] ??= {})[market] = uuid;
      else log({ event: "missing_shop", market, key, uuid });
    }
  }
  // Only partners a domain leads to; a partner is listed in every market it is in.
  const reachable = new Set(Object.values(domains).flatMap((d) => Object.values(d)));
  for (const market of markets) {
    for (const shop of sources[market].shops) {
      if (reachable.has(shop.uuid)) (partners[shop.uuid] ??= {})[market] = toEntry(market, shop);
    }
  }
  const sorted = <T>(record: Record<string, T>) =>
    Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)));
  return {
    schema: 2,
    generatedAt,
    markets: Object.fromEntries(
      markets.map((m) => [m, { locale: MARKETS[m].locale, currency: MARKETS[m].currency }]),
    ) as FeedV2["markets"],
    partners: sorted(partners),
    domains: sorted(domains),
  };
}

/**
 * The v1 file of one market: every domain of a partner that is in the market,
 * also the domains only other markets list (outnorth.com, from Denmark's list).
 */
export function toV1(feed: FeedV2, market: Market): Feed {
  const data: Record<string, FeedEntry> = {};
  for (const [key, byMarket] of Object.entries(feed.domains)) {
    const id =
      byMarket[market] ?? Object.values(byMarket).find((uuid) => feed.partners[uuid]?.[market]);
    const entry = id && feed.partners[id]?.[market];
    if (entry) data[key] = { id, ...entry };
  }
  return { schema: 1, market, ...feed.markets[market], generatedAt: feed.generatedAt, data };
}

/** Hash of everything except `generatedAt`, so unchanged data isn't republished. */
export async function contentHash(feed: Feed | FeedV2): Promise<string> {
  const { generatedAt: _, ...content } = feed;
  const bytes = new TextEncoder().encode(JSON.stringify(content));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
