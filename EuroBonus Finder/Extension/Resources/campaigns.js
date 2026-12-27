// Campaigns on the device. The background script fetches the list of the
// user's Market from API v1 and stores it under two keys:
//   matchIndex.{market}  the Match index; read on every page
//   campaigns.{market}   the Campaigns; read only on a match, on Google and in the popup
// `retry.{market}` holds the pause after the server answers without a usable list.
// `activations` holds when the user last activated a Partner, by Partner id.
// match.js (packages/utils) is loaded before this file; so is activation.js where a page reads the activation state.
globalThis.EBCampaigns = (() => {
  const api = globalThis.browser || globalThis.chrome;
  const APP_URL = "__APP_URL_SCHEME__://";
  const MARKETS = ["se", "no", "dk", "fi"];
  // The hosts and services the extension talks to or recognises.
  const config = {
    devBuild: "__CONFIGURATION__" === "Debug",
    // Our website and API v1.
    host: "__API_HOST__",
    sasShoppingHost: "onlineshopping.flysas.com",
    sasLoginHost: "auth.flysas.com",
    // Loyalty Key runs the platform behind SAS Online Shopping.
    loyaltyKeyApi: "https://onlineshopping.loyaltykey.com/api/v1",
    // Where SAS Online Shopping's own "Log in" leads: through SAS's login and back to SAS Online Shopping.
    loyaltyKeyLogin: "https://onlineshopping.loyaltykey.com/",
    // Finland only exists there in English.
    loyaltyKeyLocales: {
      se: { language: "sv", country: "SE" },
      no: { language: "nb", country: "NO" },
      dk: { language: "da", country: "DK" },
      fi: { language: "en", country: "FI" },
    },
    // Cookie Information, Cookiebot, OneTrust (banner and preference centre), CookieHub and Usercentrics:
    // their banners, and the button in them that accepts all cookies.
    consentBanners:
      "#coiOverlay, #CybotCookiebotDialog, #onetrust-banner-sdk, #onetrust-pc-sdk, .ch2-dialog, #usercentrics-cmp-ui",
    consentAccept:
      ".coi-banner__accept, #CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll, #onetrust-accept-btn-handler, " +
      "#accept-recommended-btn-handler, .ch2-allow-all-btn, #accept.uc-accept-button",
    affiliateCookie: /^(awc|_aw_(sn|m)_\d+|IR_\d+|at_gd|tduid.*)$/i,
  };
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

  const matchIndexKey = (market) => `matchIndex.${market}`;
  const campaignsKey = (market) => `campaigns.${market}`;
  const retryKey = (market) => `retry.${market}`;

  // The Match index, or null when there is none or it is too old to trust.
  // A page never fetches: when the index is due for a refresh it sends one
  // message and continues with what is stored.
  const loadIndex = async (market) => {
    const index = await read(matchIndexKey(market));
    const age = index ? Date.now() - index.checkedAt : Infinity;
    if (age > REFRESH_AFTER_MS) api.runtime.sendMessage({ type: "refresh-campaigns", market }).catch(() => {});
    return age < USABLE_FOR_MS ? index : null;
  };

  // The Match index with the Campaigns it was built from, or null. A refresh
  // can come in between the two reads, so a mismatch is read once more.
  const load = async (market) => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const index = await loadIndex(market);
      if (!index) return null;
      const stored = await read(campaignsKey(market));
      if (stored && stored.version === index.version) return { index, campaigns: stored.campaigns };
    }
    return null;
  };

  // Runs in the background script. True when the stored list is current.
  // `force` is for the popup, where a person is waiting: it skips the pause.
  const refresh = async (market, force = false) => {
    if (!MARKETS.includes(market)) return false;
    const retry = (await read(retryKey(market))) || { failures: 0, notBefore: 0 };
    if (!force && Date.now() < retry.notBefore) return false;
    try {
      const response = await fetch(`https://${config.host}/api/v1/campaigns?market=${market}`, {
        credentials: "omit",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      const body = response.ok ? await response.json().catch(() => null) : null;
      // Activate opens `url`, so only links to SAS Online Shopping are kept.
      const campaigns = (Array.isArray(body?.campaigns) ? body.campaigns : []).filter(
        (campaign) => typeof campaign?.url === "string" && campaign.url.startsWith(`https://${config.sasShoppingHost}/`),
      );
      if (!campaigns.length) {
        // The server answered without a usable list: wait 15 minutes, then twice as long each time, up to 6 hours.
        const wait = Math.min(FIRST_RETRY_MS * 2 ** retry.failures, LONGEST_RETRY_MS);
        await write({ [retryKey(market)]: { failures: retry.failures + 1, notBefore: Date.now() + wait } });
        return false;
      }
      const version = response.headers.get("ETag") || String(Date.now());
      const index = await read(matchIndexKey(market));
      const stored = await read(campaignsKey(market));
      if (index && stored && index.version === version && stored.version === version) {
        await write({ [matchIndexKey(market)]: { ...index, checkedAt: Date.now() } });
      } else {
        await api.storage.local.set({
          [matchIndexKey(market)]: { ...buildIndex(campaigns), version, checkedAt: Date.now() },
          [campaignsKey(market)]: { campaigns, version },
        });
      }
      await remove(retryKey(market));
      return true;
    } catch (e) {
      // Offline, a timeout or a full disk: no pause. The next page asks again.
      return false;
    }
  };

  const t = (key, vars = {}) =>
    Object.entries(vars).reduce(
      (message, [name, value]) => message.replaceAll(`{${name}}`, () => value),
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

  const points = (campaign) => (hasBonus(campaign) ? campaign.bonusPoints : campaign.basePoints);
  const pointsText = (campaign) => points(campaign).toLocaleString("sv-SE");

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

  // The Partner whose pill sent the user to log in. Good for as long as its pending return.
  const storePendingLogin = (partnerId) => write({ pendingLogin: partnerId });

  const clearPendingLogin = () => remove("pendingLogin");
  const hasPendingLogin = async () => !!(await getPendingReturn(await read("pendingLogin")));

  // The Partner and the page to go back to, or nothing when no login is pending.
  const takePendingLogin = async () => {
    const partnerId = await read("pendingLogin");
    await clearPendingLogin();
    const pending = partnerId && (await getPendingReturn(partnerId));
    return pending ? { partnerId, originalUrl: pending.originalUrl } : null;
  };

  // When the user last activated a Partner, by Partner id. Activations that no longer hold are dropped.
  const recordActivation = async (partnerId) => {
    const now = Date.now();
    const held = Object.entries((await read("activations")) || {}).filter(([, at]) => now - at < ACTIVATION_MS);
    await write({ activations: { ...Object.fromEntries(held), [partnerId]: now } });
  };

  const getActivatedAt = async (partnerId) => (await read("activations"))?.[partnerId];

  // For a page or the popup: the background script holds the login, the page knows its cookies.
  const readActivationState = async (campaign, hasAffiliateCookie) =>
    activationState({
      now: Date.now(),
      loginExpiresAt: await api.runtime.sendMessage({ type: "shopping-login" }).catch(() => 0),
      activatedAt: await getActivatedAt(campaign.partnerId),
      hasAffiliateCookie,
      // False for a Partner that tracks a purchase on its own side, such as Amazon.
      tracksByCookie: campaign.tracksByCookie !== false,
    });

  return {
    appURL: (path) => APP_URL + path,
    config,
    MARKETS,
    FETCH_TIMEOUT_MS,
    getMarket,
    refreshMarketFromApp,
    loadIndex,
    load,
    refresh,
    t,
    suffix,
    points,
    pointsText,
    storePendingReturn,
    clearPendingReturn,
    getPendingReturn,
    storePendingLogin,
    clearPendingLogin,
    hasPendingLogin,
    takePendingLogin,
    recordActivation,
    getActivatedAt,
    readActivationState,
  };
})();
