// @ts-check
/**
 * Matching helper. Plain ES module. No dependencies. No build step.
 * Runs unchanged in Node, the website, and a Safari extension content script.
 */

/**
 * @typedef {{ domain: string, path?: string }} DomainEntry
 * @typedef {{ name: string, domains: DomainEntry[] }} CampaignLike
 * @typedef {{ i: number, path?: string }} HostEntry
 * @typedef {{ hosts: Record<string, HostEntry[]>, names: Record<string, number> }} MatchIndex
 * @typedef {{ host: string, entries: HostEntry[], pathname: string }} HostMatch
 */

const hasOwn = (/** @type {object} */ o, /** @type {string} */ k) =>
  Object.prototype.hasOwnProperty.call(o, k);

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/**
 * Normalise a host. Returns null for IPs, localhost, empty values, one-label names.
 * @param {unknown} host
 * @returns {string | null}
 */
export function normalizeHost(host) {
  if (typeof host !== 'string') return null;
  let h = host.trim().toLowerCase();
  if (!h) return null;
  if (h.includes(':') || h.startsWith('[')) return null; // IPv6 or port
  try {
    h = new URL('http://' + h).hostname; // punycode, canonical numeric hosts
  } catch {
    return null;
  }
  h = h.replace(/\.$/, '');
  if (h.startsWith('www.')) h = h.slice(4);
  if (!h || h === 'localhost' || h.endsWith('.localhost')) return null;
  if (IPV4.test(h) || h.includes(':')) return null;
  const labels = h.split('.');
  if (labels.length < 2 || labels.some((l) => !l)) return null;
  return h;
}

const TLD_END = /\.(?:co\.uk|com|net|org|eu|se|no|dk|fi|de|nl|uk|io)$/;
const FORM_END = /\s+(?:ab|as|asa|aps|a\/s|oy|oyj|ltd|gmbh|inc)$/;

/**
 * Normalise a partner name for exact matching.
 * @param {unknown} name
 * @returns {string}
 */
export function normalizeName(name) {
  if (typeof name !== 'string') return '';
  let s = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .trim();
  s = s.replace(TLD_END, '').trim();
  s = s.replace(FORM_END, '');
  return s.replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * @param {string | undefined} p
 * @returns {string | undefined}
 */
function normalizePath(p) {
  if (typeof p !== 'string' || !p.startsWith('/')) return undefined;
  const t = p.toLowerCase().replace(/\/+$/, '');
  return t === '' ? undefined : t;
}

/**
 * Build the index. The only function that visits every campaign.
 * @param {CampaignLike[]} campaigns
 * @returns {MatchIndex}
 */
export function buildIndex(campaigns) {
  /** @type {Record<string, HostEntry[]>} */
  const hosts = Object.create(null);
  /** @type {Record<string, number>} */
  const names = Object.create(null);
  /** @type {Set<string>} */
  const clash = new Set();
  if (!Array.isArray(campaigns)) return { hosts, names };
  for (let i = 0; i < campaigns.length; i++) {
    const c = campaigns[i];
    if (!c) continue;
    if (Array.isArray(c.domains)) {
      for (const d of c.domains) {
        const h = d && normalizeHost(d.domain);
        if (!h) continue;
        const path = normalizePath(d.path);
        const list = hosts[h] || (hosts[h] = []);
        list.push(path ? { i, path } : { i });
      }
    }
    const n = normalizeName(c.name);
    if (n.length < 3 || clash.has(n)) continue;
    if (n in names && names[n] !== i) {
      delete names[n];
      clash.add(n);
    } else {
      names[n] = i;
    }
  }
  return { hosts, names };
}

/**
 * Cheap step: keyed host lookup, parent labels down to two labels.
 * @param {MatchIndex} index
 * @param {unknown} url
 * @returns {HostMatch | null}
 */
export function matchHost(index, url) {
  try {
    if (!index || typeof url !== 'string') return null;
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    let host = normalizeHost(u.hostname);
    if (!host) return null;
    const hosts = index.hosts;
    for (;;) {
      if (hasOwn(hosts, host)) {
        const entries = hosts[host];
        if (Array.isArray(entries) && entries.length) {
          let pathname = u.pathname.toLowerCase();
          try {
            pathname = decodeURIComponent(pathname);
          } catch {}
          return { host, entries, pathname };
        }
      }
      const dot = host.indexOf('.');
      if (dot < 0 || host.indexOf('.', dot + 1) < 0) return null;
      host = host.slice(dot + 1);
    }
  } catch {
    return null;
  }
}

/**
 * Find the campaign position for a page URL, or -1.
 * @param {MatchIndex} index
 * @param {unknown} url
 * @returns {number}
 */
export function matchUrl(index, url) {
  const m = matchHost(index, url);
  if (!m) return -1;
  const { entries, pathname } = m;
  let best = -1;
  let bestLen = -1;
  let noPath = -1;
  for (const e of entries) {
    const p = e.path;
    if (!p) {
      if (noPath < 0) noPath = e.i;
    } else if ((pathname === p || pathname.startsWith(p + '/')) && p.length > bestLen) {
      best = e.i;
      bestLen = p.length;
    }
  }
  if (best >= 0) return best;
  if (noPath >= 0) return noPath;
  return entries[0].i;
}

/**
 * Find the campaign position for a partner name, or -1.
 * @param {MatchIndex} index
 * @param {unknown} name
 * @returns {number}
 */
export function matchName(index, name) {
  try {
    const n = normalizeName(name);
    if (n.length < 3 || !index || !index.names || !hasOwn(index.names, n)) return -1;
    const i = index.names[n];
    return typeof i === 'number' ? i : -1;
  } catch {
    return -1;
  }
}
