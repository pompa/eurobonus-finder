// Campaigns on the device. The background script fetches the list of the
// user's Market from API v1 and stores it under two keys:
//   hosts.{market}      the match index; read on every page
//   campaigns.{market}  the Campaigns; read only on a match, on Google and in the popup
// `buildIndex` comes from match.js (packages/utils/match.js), loaded before this file.
globalThis.EBCampaigns = (() => {
  const api = globalThis.browser || globalThis.chrome;
  const API_URL = "https://__API_HOST__/api/v1";
  const APP_URL = "__APP_URL_SCHEME__://";
  const MARKETS = ["se", "no", "dk", "fi"];
  const DEFAULT_MARKET = "se";
  const MINUTE_MS = 60 * 1000;
  const HOUR_MS = 60 * MINUTE_MS;
  const REFRESH_AFTER_MS = 6 * HOUR_MS;
  const USABLE_FOR_MS = 14 * 24 * HOUR_MS;
  const FETCH_TIMEOUT_MS = 10 * 1000;
  const FIRST_RETRY_MS = 15 * MINUTE_MS;
  const LONGEST_RETRY_MS = 6 * HOUR_MS;
  const PENDING_RETURN_TTL_MS = HOUR_MS;
  const NATIVE_REPLY_TIMEOUT_MS = 2000;

  const read = async (key) => {
    try {
      return (await api.storage.local.get([key]))[key];
    } catch (e) {
      return undefined;
    }
  };
  const write = (items) => api.storage.local.set(items).catch(() => {});
  const remove = (key) => api.storage.local.remove([key]).catch(() => {});

  const getMarket = async () => {
    const market = await read("market");
    return MARKETS.includes(market) ? market : DEFAULT_MARKET;
  };

  const refreshMarketFromApp = async () => {
    try {
      const reply = await Promise.race([
        api.runtime.sendNativeMessage("application.id", { type: "get-market" }),
        new Promise((resolve) => setTimeout(resolve, NATIVE_REPLY_TIMEOUT_MS)),
      ]);
      if (reply && MARKETS.includes(reply.market)) await write({ market: reply.market });
    } catch (e) {}
  };

  const hostsKey = (market) => `hosts.${market}`;
  const campaignsKey = (market) => `campaigns.${market}`;
  const retryKey = (market) => `retry.${market}`;

  // The match index, or null when there is none or it is too old to trust.
  // A page never fetches: when the index is due for a refresh it sends one
  // message and continues with what is stored.
  const loadIndex = async (market) => {
    const index = await read(hostsKey(market));
    const age = index ? Date.now() - index.checkedAt : Infinity;
    if (age > REFRESH_AFTER_MS) api.runtime.sendMessage({ type: "refresh-campaigns", market }).catch(() => {});
    return age < USABLE_FOR_MS ? index : null;
  };

  // The Campaigns the index was built from, or null when a refresh came in between.
  const loadCampaigns = async (market, index) => {
    const stored = await read(campaignsKey(market));
    return stored && stored.version === index.version ? stored.campaigns : null;
  };

  // For the background script and the popup. True when the stored list is current.
  const refresh = async (market) => {
    if (!MARKETS.includes(market)) return false;
    const retry = (await read(retryKey(market))) || { failures: 0, notBefore: 0 };
    if (Date.now() < retry.notBefore) return false;
    try {
      const response = await fetch(`${API_URL}/campaigns?market=${market}`, {
        credentials: "omit",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { campaigns } = await response.json();
      if (!Array.isArray(campaigns) || !campaigns.length) throw new Error("No Campaigns");
      const version = response.headers.get("ETag") || String(Date.now());
      await api.storage.local.set({
        [hostsKey(market)]: { ...buildIndex(campaigns), version, checkedAt: Date.now() },
        [campaignsKey(market)]: { campaigns, version },
      });
      await remove(retryKey(market));
      return true;
    } catch (e) {
      // Wait 15 minutes after the first failure, then twice as long each time, up to 6 hours.
      const wait = Math.min(FIRST_RETRY_MS * 2 ** retry.failures, LONGEST_RETRY_MS);
      await write({ [retryKey(market)]: { failures: retry.failures + 1, notBefore: Date.now() + wait } });
      return false;
    }
  };

  const t = (key, vars = {}) =>
    Object.entries(vars).reduce(
      (message, [name, value]) => message.replaceAll(`{${name}}`, value),
      api.i18n.getMessage(key) || key,
    );

  const suffix = (campaign, market, short = false) =>
    campaign.kind === "fixed"
      ? t("suffixFixed")
      : t(short ? "suffixVariableShort" : "suffixVariable", { unit: market === "fi" ? "€" : "kr" });

  // A Bonus past its last day is not shown, whatever is stored.
  const hasBonus = (campaign) =>
    campaign.bonusPoints != null &&
    (campaign.bonusEndsOn == null || campaign.bonusEndsOn >= new Date().toISOString().slice(0, 10));

  const effectivePoints = (campaign) =>
    (hasBonus(campaign) ? campaign.bonusPoints : campaign.basePoints).toLocaleString("sv-SE");

  // The page a user was on when they tapped Activate, by Partner id.
  const pendingReturnKey = (partnerId) => `pendingSasShoppingReturn.${partnerId}`;

  const storePendingReturn = (partnerId, originalUrl) =>
    write({ [pendingReturnKey(partnerId)]: { originalUrl, timestamp: Date.now() } });

  const clearPendingReturn = (partnerId) => remove(pendingReturnKey(partnerId));

  const getPendingReturn = async (partnerId) => {
    const pending = await read(pendingReturnKey(partnerId));
    if (!pending) return null;
    if (Date.now() - pending.timestamp < PENDING_RETURN_TTL_MS) return pending;
    await clearPendingReturn(partnerId);
    return null;
  };

  return {
    appURL: (path) => APP_URL + path,
    getMarket,
    refreshMarketFromApp,
    loadIndex,
    loadCampaigns,
    refresh,
    t,
    suffix,
    effectivePoints,
    storePendingReturn,
    clearPendingReturn,
    getPendingReturn,
  };
})();
