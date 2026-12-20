// @ts-check
/**
 * Whether a Partner is activated for the user, from what is stored and what the page shows.
 * Plain ES module, no dependencies, no build step.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long an activation holds. */
export const ACTIVATION_MS = 7 * DAY_MS;

/**
 * An activation holds for 7 days while the Partner's affiliate cookie is on the page.
 * A Partner with no cookie to check is trusted for one day.
 * @param {{ now: number, loginExpiresAt?: number, activatedAt?: number, hasAffiliateCookie: boolean, tracksByCookie: boolean }} input
 * @returns {'activated' | 'cookiesNeeded' | 'ready' | 'loginRequired'}
 */
export function activationState({
  now,
  loginExpiresAt,
  activatedAt,
  hasAffiliateCookie,
  tracksByCookie,
}) {
  const holds = activatedAt && now - activatedAt < (tracksByCookie ? ACTIVATION_MS : DAY_MS);
  if (holds) return tracksByCookie && !hasAffiliateCookie ? 'cookiesNeeded' : 'activated';
  return loginExpiresAt && loginExpiresAt > now ? 'ready' : 'loginRequired';
}
