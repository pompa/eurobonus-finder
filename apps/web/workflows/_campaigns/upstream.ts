// The SAS client. Upstream is SAS's two public lists per Market: the domain
// list (domain → shop id) and the shop list. Unauthenticated GETs only.
import type { Market } from '@schema';
import { NonRetryableError } from 'cloudflare:workflows';
import { logger } from 'void/log';
import { z } from 'zod';

const API = 'https://onlineshopping.loyaltykey.com/api';

/** Upstream's locale of each Market. Finland exists only in English (`fi-FI` is empty). */
export const UPSTREAM = {
  se: { locale: 'sv-SE', shopPath: 'sv-SE/butiker' },
  no: { locale: 'nb-NO', shopPath: 'nb-NO/butikker' },
  dk: { locale: 'da-DK', shopPath: 'da-DK/butikker' },
  fi: { locale: 'en-FI', shopPath: 'fi/shops' },
} as const satisfies Record<Market, { locale: string; shopPath: string }>;

/** `/browser-extension/sas/{locale}/shops`: domain (with an optional path) → shop id. */
export const domainListSchema = z.record(z.string(), z.string());
export type DomainList = z.infer<typeof domainListSchema>;

/** `/v1/shops`: only the fields we store. zod drops the others. */
export const shopSchema = z.object({
  uuid: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
  commission_type: z.string(),
  points: z.number().int(),
  points_campaign: z.number().int().nullable(),
  has_campaign: z.union([z.boolean(), z.number()]).transform(Boolean),
  campaign_ends_date: z.string().nullable(),
});
export type Shop = z.infer<typeof shopSchema>;

const shopListSchema = z.object({ data: z.array(shopSchema) });

export interface Source {
  list: DomainList;
  shops: Shop[];
}

async function getJson<T>(url: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'eurobonus-finder (+https://eurobonus.pompa.se)',
    },
  });
  // An unknown locale comes back as an HTML 404 page, not JSON.
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
    throw new Error(`${res.status} ${res.headers.get('content-type')} from ${url}`);
  }
  const parsed = schema.safeParse(await res.json());
  if (parsed.success) return parsed.data;
  // The format changed. A retry does not help.
  logger.error('upstream.invalid', { url, issues: parsed.error.issues.slice(0, 20) });
  throw new NonRetryableError(`Upstream format changed: ${url}`);
}

export async function fetchSource(market: Market): Promise<Source> {
  const { locale } = UPSTREAM[market];
  const [language = '', country = ''] = locale.split('-');
  const shopsUrl = new URL(`${API}/v1/shops`);
  shopsUrl.searchParams.set('filter[channel]', 'SAS');
  shopsUrl.searchParams.set('filter[language]', language);
  shopsUrl.searchParams.set('filter[country]', country);
  // Without `amount` the API paginates at 32. `compressed` must be absent:
  // any value but "0" removes the points and campaign fields.
  shopsUrl.searchParams.set('filter[amount]', '5000');

  const [list, shops] = await Promise.all([
    getJson(`${API}/browser-extension/sas/${locale}/shops`, domainListSchema),
    getJson(shopsUrl.href, shopListSchema),
  ]);
  return { list, shops: shops.data };
}
