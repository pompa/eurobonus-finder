globalThis.EBFeed = (() => {
  const api = globalThis.browser || globalThis.chrome;
  const FEED_BASE = "https://__FEED_HOST__";
  const APP_URL = "__APP_URL_SCHEME__://";
  const MARKETS = ["se", "no", "dk", "fi"];
  const DEFAULT_MARKET = "se";
  const FEED_CACHE_TTL_MS = 60 * 60 * 1000;
  const PENDING_RETURN_TTL_MS = 60 * 60 * 1000;
  const NATIVE_REPLY_TIMEOUT_MS = 2000;

  const read = async (key) => {
    try {
      return (await api.storage.local.get([key]))[key];
    } catch (e) {
      return undefined;
    }
  };
  const write = (key, value) => api.storage.local.set({ [key]: value }).catch(() => {});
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
      if (reply && MARKETS.includes(reply.market)) await write("market", reply.market);
    } catch (e) {}
  };

  // Feed v2: every market in one file, from the feed worker's fixed address.
  const loadFeedFile = async () => {
    const cached = await read("feed.v2");
    if (cached && Date.now() - cached.timestamp < FEED_CACHE_TTL_MS) return cached.feed;
    try {
      const response = await fetch(`${FEED_BASE}/feed?schema=2`, { credentials: "omit" });
      const feed = await response.json();
      if (!response.ok || feed.schema !== 2) return null;
      await write("feed.v2", { feed, timestamp: Date.now() });
      return feed;
    } catch (e) {
      return null;
    }
  };

  // The partner a domain leads to: the one the market lists it for, else one that is in the market.
  const partnerIdFor = (feed, key, market) => {
    const byMarket = feed.domains[key];
    return byMarket[market] || Object.values(byMarket).find((id) => feed.partners[id][market]) || Object.values(byMarket)[0];
  };

  // Domain key → the partner's offer in the user's market, for every partner in that market.
  const loadFeed = async (market) => {
    const feed = await loadFeedFile();
    if (!feed) return null;
    const shops = {};
    for (const key of Object.keys(feed.domains)) {
      const offer = feed.partners[partnerIdFor(feed, key, market)][market];
      if (offer) shops[key] = offer;
    }
    return shops;
  };

  // A partner that isn't in the user's market: its name and the markets it is in, or null.
  const partnerElsewhere = async (urlStr, market) => {
    const feed = await loadFeedFile();
    const key = feed && matchKey(urlStr, feed.domains);
    if (!key) return null;
    const offers = feed.partners[partnerIdFor(feed, key, market)];
    if (offers[market]) return null;
    const markets = MARKETS.filter((m) => offers[m]);
    return { name: offers[markets[0]].name, markets };
  };

  const matchKey = (urlStr, shops) => {
    if (!URL.canParse(urlStr)) return null;
    const url = new URL(urlStr);
    const firstSegment = url.pathname.split("/").find(Boolean);
    const labels = url.hostname.toLowerCase().replace(/^www\./, "").split(".");
    for (let i = 0; i + 2 <= labels.length; i++) {
      const host = labels.slice(i).join(".");
      const hostAndSegment = `${host}/${(firstSegment || "").toLowerCase()}`;
      if (shops[hostAndSegment]) return hostAndSegment;
      if (shops[host]) return host;
    }
    return null;
  };

  const hostOfKey = (key) => key.split("/")[0];

  const t = (key, vars = {}) =>
    Object.entries(vars).reduce(
      (message, [name, value]) => message.replaceAll(`{${name}}`, value),
      api.i18n.getMessage(key) || key,
    );

  const suffix = (shop, market, short = false) =>
    shop.type === "fixed"
      ? t("suffixFixed")
      : t(short ? "suffixVariableShort" : "suffixVariable", { unit: market === "fi" ? "€" : "kr" });

  const effectivePoints = (shop) =>
    (parseInt((shop.campaign && shop.campaignPoints) || shop.points, 10) || 0).toLocaleString("sv-SE");

  const pendingReturnKey = (shopKey) => `pendingSasShoppingReturn.${shopKey}`;

  const storePendingReturn = (shopKey, originalUrl) =>
    write(pendingReturnKey(shopKey), { originalUrl, timestamp: Date.now() });

  const clearPendingReturn = (shopKey) => remove(pendingReturnKey(shopKey));

  const getPendingReturn = async (shopKey) => {
    const pending = await read(pendingReturnKey(shopKey));
    if (!pending) return null;
    if (Date.now() - pending.timestamp < PENDING_RETURN_TTL_MS) return pending;
    await clearPendingReturn(shopKey);
    return null;
  };

  return {
    appURL: (path) => APP_URL + path,
    getMarket,
    refreshMarketFromApp,
    loadFeed,
    partnerElsewhere,
    matchKey,
    hostOfKey,
    t,
    suffix,
    effectivePoints,
    storePendingReturn,
    clearPendingReturn,
    getPendingReturn,
  };
})();
