// @ts-check
/**
 * @typedef {{ basePoints: number, bonusPoints?: number | null, bonusEndsOn?: string | null }} Points
 */

/** @returns {string} the current UTC date as 'YYYY-MM-DD' */
export function today() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * True while a Bonus runs. A Bonus without an end date runs until a Run clears it.
 * @param {Points} campaign
 * @param {string} [date] 'YYYY-MM-DD', default the current UTC date
 * @returns {boolean}
 */
export function hasBonus(campaign, date = today()) {
  return (
    campaign.bonusPoints != null && (campaign.bonusEndsOn == null || campaign.bonusEndsOn >= date)
  );
}

/**
 * The points to show: the Bonus points while a Bonus runs, else the base points.
 * @param {Points} campaign
 * @param {string} [date] 'YYYY-MM-DD', default the current UTC date
 * @returns {number}
 */
export function effectivePoints(campaign, date = today()) {
  return hasBonus(campaign, date)
    ? /** @type {number} */ (campaign.bonusPoints)
    : campaign.basePoints;
}
