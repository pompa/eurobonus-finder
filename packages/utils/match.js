// @ts-check
/**
 * Matches a page URL or a Partner name to a Campaign. Keyed lookups only:
 * `buildIndex` is the one function that visits every Campaign.
 * Plain ES module, no dependencies, no build step. No function throws on bad input.
 */

/**
 * @typedef {{ domain: string, path?: string }} Domain
 * @typedef {{ name: string, domains: Domain[] }} Campaign
 * @typedef {{ position: number, path?: string }} HostEntry `position` is the Campaign's place in the list.
 * @typedef {{ hosts: Record<string, HostEntry[]>, names: Record<string, number> }} MatchIndex
 */

/**
 * `URL.parse` is not in Safari before version 18.
 * @param {string} value
 * @returns {URL | null}
 */
function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

const ipv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const topLevelDomain = /\.(?:co\.uk|com|net|org|eu|se|no|dk|fi|de|nl|uk|io)$/;
const companyForm = /\s+(?:ab|as|asa|aps|a\/s|oy|oyj|ltd|gmbh|inc)$/;

/**
 * Lowercase, no `www.`, ASCII form. Null for an IP address, localhost, a port or a one-label name.
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeHost(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed.includes(':')) return null; // a port or IPv6
  const url = parseUrl(`http://${trimmed}`);
  if (!url) return null;
  const host = url.hostname.replace(/\.$/, '').replace(/^www\./, '');
  if (host === 'localhost' || host.endsWith('.localhost') || ipv4.test(host)) return null;
  const labels = host.split('.');
  return labels.length >= 2 && labels.every(Boolean) ? host : null;
}

/**
 * A Partner name for exact matching: no accents, no top-level domain or company form, letters and digits only.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .trim()
    .replace(topLevelDomain, '')
    .trim()
    .replace(companyForm, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * @param {string | undefined} value
 * @returns {string | undefined}
 */
function normalizePath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined;
  return value.toLowerCase().replace(/\/+$/, '') || undefined;
}

/**
 * Builds the host and name maps. Run it once, when a list is stored.
 * @param {Campaign[]} campaigns
 * @returns {MatchIndex}
 */
export function buildIndex(campaigns) {
  /** @type {Record<string, HostEntry[]>} */
  const hosts = Object.create(null);
  /** @type {Record<string, number>} */
  const names = Object.create(null);
  /** @type {Set<string>} */
  const sharedNames = new Set();
  if (!Array.isArray(campaigns)) return { hosts, names };

  for (const [position, campaign] of campaigns.entries()) {
    if (!campaign) continue;
    for (const domain of Array.isArray(campaign.domains) ? campaign.domains : []) {
      const host = domain && normalizeHost(domain.domain);
      if (!host) continue;
      const path = normalizePath(domain.path);
      (hosts[host] ??= []).push(path ? { position, path } : { position });
    }
    // Two Campaigns with the same name match nothing.
    const name = normalizeName(campaign.name);
    if (name.length < 3 || sharedNames.has(name)) continue;
    if (name in names) {
      delete names[name];
      sharedNames.add(name);
    } else {
      names[name] = position;
    }
  }
  return { hosts, names };
}

/**
 * The cheap step: looks up the host, then each parent host down to two labels.
 * @param {MatchIndex} index
 * @param {unknown} url
 * @returns {{ host: string, entries: HostEntry[], pathname: string } | null}
 */
export function matchHost(index, url) {
  const parsed = typeof url === 'string' ? parseUrl(url) : null;
  if (!index?.hosts || !parsed || !/^https?:$/.test(parsed.protocol)) return null;

  let host = normalizeHost(parsed.hostname);
  while (host) {
    const entries = Object.hasOwn(index.hosts, host) ? index.hosts[host] : undefined;
    if (entries?.length) return { host, entries, pathname: decodePathname(parsed.pathname) };
    const parent = host.slice(host.indexOf('.') + 1);
    host = parent.includes('.') ? parent : null;
  }
  return null;
}

/** @param {string} pathname */
function decodePathname(pathname) {
  try {
    return decodeURIComponent(pathname.toLowerCase());
  } catch {
    return pathname.toLowerCase();
  }
}

/**
 * The position of the Campaign for a page URL, or -1. Among the Campaigns of
 * the host: the longest Path the page is under, then one without a Path, then the first.
 * @param {MatchIndex} index
 * @param {unknown} url
 * @returns {number}
 */
export function matchUrl(index, url) {
  const match = matchHost(index, url);
  if (!match) return -1;
  /** @type {HostEntry | undefined} */
  let underPath;
  /** @type {HostEntry | undefined} */
  let withoutPath;
  for (const entry of match.entries) {
    if (!entry.path) {
      withoutPath ??= entry;
    } else if (match.pathname === entry.path || match.pathname.startsWith(`${entry.path}/`)) {
      if (!underPath?.path || entry.path.length > underPath.path.length) underPath = entry;
    }
  }
  return (underPath ?? withoutPath ?? match.entries[0]).position;
}

/**
 * The position of the Campaign for a Partner name, or -1.
 * @param {MatchIndex} index
 * @param {unknown} name
 * @returns {number}
 */
export function matchName(index, name) {
  const normalized = normalizeName(name);
  if (normalized.length < 3 || !index?.names || !Object.hasOwn(index.names, normalized)) return -1;
  return index.names[normalized];
}
