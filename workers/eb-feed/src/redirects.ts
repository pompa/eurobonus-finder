// Some partners' listed domains only redirect to the site people shop on
// (www.outnorth.se → www.outnorth.com/se). This resolves where each listed
// entry lands so the feed can key the landing host too.

import { USER_AGENT } from "./upstream.ts";

/** Listed entry → host it landed on (`null`: its own) and when we looked. */
export type RedirectCache = Record<string, { target: string | null; checkedAt: string }>;

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

const MAX_HOPS = 5;
const CONCURRENCY = 4;
const TIMEOUT_MS = 10_000;

export const bareHost = (host: string) =>
  host
    .trim()
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/\.$/, "");

/** A domain list's entries (`host` or `host/path`) as listed: they are what we request. */
export const listedEntries = (list: Record<string, string>): string[] => [
  ...new Set(
    Object.keys(list)
      .map((raw) => raw.trim())
      .filter(Boolean),
  ),
];

/** Follows redirects from `https://entry`; the landing host, or null if it stays on the entry's host. */
async function resolveTarget(
  entry: string,
  budget: { requests: number },
  fetcher: Fetcher,
): Promise<string | null> {
  let url = `https://${entry}`;
  const listed = bareHost(new URL(url).hostname);
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    if (budget.requests <= 0) throw new Error("out of budget");
    budget.requests--;
    const res = await fetcher(url, {
      redirect: "manual",
      headers: { accept: "text/html", "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await res.body?.cancel();
    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location) {
      const landed = bareHost(new URL(url).hostname);
      return landed === listed ? null : landed;
    }
    url = new URL(location, url).href;
  }
  throw new Error("too many redirects");
}

/**
 * Re-checks the least recently checked entries (never-checked first) until
 * `maxRequests` is spent, so every run costs the same and the whole list
 * rotates over time. Entries no longer listed are dropped; one that fails
 * keeps its last known target.
 */
export async function refreshRedirects(
  cache: RedirectCache,
  entries: string[],
  now: string,
  maxRequests: number,
  fetcher: Fetcher = fetch,
  log: (msg: object) => void = () => {},
): Promise<RedirectCache> {
  const next: RedirectCache = {};
  for (const entry of entries) next[entry] = cache[entry] ?? { target: null, checkedAt: "" };

  const queue = entries.toSorted((a, b) => next[a]!.checkedAt.localeCompare(next[b]!.checkedAt));
  const budget = { requests: maxRequests };
  let checked = 0;
  let failed = 0;
  let active = 0;
  const worker = async () => {
    // Keep a request in hand for each entry already under way, so a redirect
    // chain is rarely cut short by the budget.
    while (budget.requests > active) {
      const host = queue.shift();
      if (!host) return;
      active++;
      const previous = next[host]!.target;
      try {
        const target = await resolveTarget(host, budget, fetcher);
        next[host] = { target, checkedAt: now };
        if (target !== previous) log({ event: "redirect_changed", entry: host, target, previous });
        checked++;
      } catch (error) {
        // Cut short by the budget: leave it first in line for the next run.
        if (budget.requests > 0) {
          next[host] = { target: previous, checkedAt: now };
          log({ event: "redirect_failed", entry: host, error: String(error) });
          checked++;
          failed++;
        }
      } finally {
        active--;
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  log({ event: "redirects_checked", checked, failed, total: entries.length });
  return next;
}

/** A cache where nothing has been checked yet, from known `entry → target` pairs. */
export const seedCache = (seed: Record<string, string>): RedirectCache =>
  Object.fromEntries(
    Object.entries(seed).map(([host, target]) => [host, { target, checkedAt: "" }]),
  );

/** The `entry → target` view of a cache that `normalize` takes. */
export const targetsOf = (cache: RedirectCache): Record<string, string | null> =>
  Object.fromEntries(Object.entries(cache).map(([host, entry]) => [host, entry.target]));
