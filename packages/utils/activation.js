// @ts-check
/**
 * Whether a Partner is activated for the user, from what is stored and what the page shows.
 * Plain ES module, no dependencies, no build step.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * An activation holds for 7 days while the Partner's affiliate cookie is on the page.
 * A Partner with no cookie to check is trusted for one day.
 * @param {{ now: number, loginExpiresAt?: number, activatedAt?: number, hasAffiliateCookie: boolean, checksCookie: boolean }} input
 * @returns {'activated' | 'cookiesNeeded' | 'ready' | 'loginRequired'}
 */
export function activationState({
  now,
  loginExpiresAt,
  activatedAt,
  hasAffiliateCookie,
  checksCookie,
}) {
  const age = activatedAt ? now - activatedAt : Infinity;
  if (!checksCookie && age < DAY_MS) return 'activated';
  if (checksCookie && age < 7 * DAY_MS) return hasAffiliateCookie ? 'activated' : 'cookiesNeeded';
  return loginExpiresAt && loginExpiresAt > now ? 'ready' : 'loginRequired';
}
