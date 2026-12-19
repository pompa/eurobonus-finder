// @ts-check
/**
 * @typedef {{ basePoints: number, bonusPoints?: number | null, bonusEndsOn?: string | null }} PointsLike
 */

/** @returns {string} current UTC date as YYYY-MM-DD */
const utcToday = () => new Date().toISOString().slice(0, 10);

/**
 * True when a bonus is set and has not ended.
 * @param {PointsLike} campaign
 * @param {string} [today] 'YYYY-MM-DD', default current UTC date
 * @returns {boolean}
 */
export function hasBonus(campaign, today = utcToday()) {
  return (
    campaign.bonusPoints != null &&
    typeof campaign.bonusEndsOn === "string" &&
    campaign.bonusEndsOn >= today
  );
}

/**
 * Points to show: bonusPoints while a bonus runs, else basePoints.
 * @param {PointsLike} campaign
 * @param {string} [today] 'YYYY-MM-DD', default current UTC date
 * @returns {number}
 */
export function effectivePoints(campaign, today = utcToday()) {
  return hasBonus(campaign, today)
    ? /** @type {number} */ (campaign.bonusPoints)
    : campaign.basePoints;
}
