// Upstream: SAS's two public lists per Market. Unauthenticated GETs only.
import type { Market } from '@schema';
import { NonRetryableError } from 'cloudflare:workflows';
import { logger } from 'void/log';
import { z } from 'zod';

const apiUrl = 'https://onlineshopping.loyaltykey.com/api';

/** Upstream's locale of each Market. Finland exists only in English (`fi-FI` is empty). */
export const upstreamLocales = {
  se: { locale: 'sv-SE', shopPath: 'sv-SE/butiker' },
  no: { locale: 'nb-NO', shopPath: 'nb-NO/butikker' },
  dk: { locale: 'da-DK', shopPath: 'da-DK/butikker' },
  fi: { locale: 'en-FI', shopPath: 'fi/shops' },
} satisfies Record<Market, { locale: string; shopPath: string }>;

/** `/browser-extension/sas/{locale}/shops`: domain, with an optional path, → shop id. */
const DomainList = z.record(z.string(), z.string());

/** '2026-09-20…' or '20.09.2026' → '2026-09-20'. Any other format fails the Run. */
const UpstreamDate = z
  .string()
  .transform((value) => {
    const european = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
    return european ? `${european[3]}-${european[2]}-${european[1]}` : value.slice(0, 10);
  })
  .pipe(z.iso.date());

/** `/v1/shops`: only the fields we store. zod drops the others. */
const Shop = z.object({
  uuid: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  commission_type: z.string(),
  points: z.number().int(),
  points_campaign: z.number().int().nullable(),
  has_campaign: z.union([z.boolean(), z.number()]).transform(Boolean),
  campaign_ends_date: z.preprocess((value) => value || null, UpstreamDate.nullable()),
});
export type Shop = z.infer<typeof Shop>;

const ShopList = z.object({ data: z.array(Shop) });

async function getJson<T>(url: string, schema: z.ZodType<T>) {
  const response = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'eurobonus-finder (+https://eurobonus.pompa.se)',
    },
  });
  // An unknown locale comes back as an HTML 404 page, not JSON.
  const contentType = response.headers.get('content-type');
  if (!response.ok || !contentType?.includes('application/json')) {
    throw new Error(`${response.status} ${contentType} from ${url}`);
  }
  const parsed = schema.safeParse(await response.json());
  if (parsed.success) return parsed.data;
  // The format changed. A retry does not help.
  logger.error('upstream.invalid', { url, issues: parsed.error.issues.slice(0, 20) });
  throw new NonRetryableError(`Upstream format changed: ${url}`);
}

export async function fetchUpstream(market: Market) {
  const { locale } = upstreamLocales[market];
  const [language = '', country = ''] = locale.split('-');
  const shopsUrl = new URL(`${apiUrl}/v1/shops`);
  shopsUrl.searchParams.set('filter[channel]', 'SAS');
  shopsUrl.searchParams.set('filter[language]', language);
  shopsUrl.searchParams.set('filter[country]', country);
  // Without `amount` the API paginates at 32. `compressed` must be absent:
  // any value but "0" removes the points and campaign fields.
  shopsUrl.searchParams.set('filter[amount]', '5000');

  const [domainList, shopList] = await Promise.all([
    getJson(`${apiUrl}/browser-extension/sas/${locale}/shops`, DomainList),
    getJson(shopsUrl.href, ShopList),
  ]);
  return { domainList, shops: shopList.data };
}

export type Upstream = Awaited<ReturnType<typeof fetchUpstream>>;
