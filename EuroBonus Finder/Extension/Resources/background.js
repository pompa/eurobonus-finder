importScripts("match.js", "campaigns.js");

const api = globalThis.browser || globalThis.chrome;

const { config } = EBCampaigns;

const ALL_SITES_PATTERNS = [["*://*/*"], ["https://*/*", "http://*/*"], ["<all_urls>"]];
const TUTORIAL_STEPS = ["badgeTapped", "activateTapped", "returned", "finished", "dismissed"];

const sendToApp = (message) => api.runtime.sendNativeMessage("application.id", message);

const readGrants = async () => {
  const granted = await Promise.all(
    ALL_SITES_PATTERNS.map((origins) => api.permissions.contains({ origins }).catch(() => false)),
  );
  return { hasAllUrls: granted.includes(true) };
};

// The ping is also how the app knows the extension is on: on a Mac running the
// iPhone app, Safari's own state check can't see Mac Safari. So it goes out when
// the grants change, when asked, and otherwise at most once per PING_EVERY_MS.
const PING_EVERY_MS = 60 * 60 * 1000;

const reportGrantsToApp = async (origin = "", evenIfUnchanged = false) => {
  const grants = await readGrants();
  const fingerprint = JSON.stringify(grants);
  try {
    const { reportedPermissions, reportedAt = 0 } = await api.storage.local.get(["reportedPermissions", "reportedAt"]);
    const fresh = Date.now() - reportedAt < PING_EVERY_MS;
    if (!evenIfUnchanged && reportedPermissions === fingerprint && fresh) return;
    await sendToApp({ type: "host-permission-ping", origin, ...grants, timestamp: Date.now() });
    await api.storage.local.set({ reportedPermissions: fingerprint, reportedAt: Date.now() });
  } catch (e) {}
};

const setTutorial = async (tutorial) => {
  await api.storage.local.set({ tutorial });
  sendToApp({ type: "tutorial", tutorial }).catch(() => {});
  return tutorial;
};

const stampTutorial = async (step) => {
  const { tutorial = {} } = await api.storage.local.get("tutorial");
  if (!TUTORIAL_STEPS.includes(step) || tutorial[step]) return tutorial;
  return setTutorial({ ...tutorial, [step]: Date.now() });
};

const wipe = async (lastResetAt) => {
  await api.storage.session.clear();
  await api.storage.local.clear();
  await api.storage.local.set({ lastResetAt });
};

const applyResetsFromApp = async () => {
  try {
    const app = await sendToApp({ type: "get-last-reset-at" });
    const local = await api.storage.local.get(["lastResetAt", "lastTutorialResetAt"]);
    if (app.lastResetAt && app.lastResetAt !== local.lastResetAt) await wipe(app.lastResetAt);
    if (app.lastTutorialResetAt && app.lastTutorialResetAt !== local.lastTutorialResetAt) {
      await api.storage.local.set({ tutorial: {}, lastTutorialResetAt: app.lastTutorialResetAt });
    }
  } catch (e) {}
};

const resetAppAndExtension = async () => {
  const { lastResetAt } = await sendToApp({ type: "reset" });
  await wipe(lastResetAt);
  return { lastResetAt };
};

// One fetch per Market at a time, however many pages ask. The popup's forced refresh runs on its own.
const refreshes = {};
const refreshCampaigns = (market, force) =>
  force
    ? EBCampaigns.refresh(market, true)
    : (refreshes[market] ??= EBCampaigns.refresh(market).finally(() => delete refreshes[market]));

// When the login ends, or 0 for no token or one that cannot be read.
const tokenExpiry = (token) => {
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp * 1000 || 0;
  } catch (e) {
    return 0;
  }
};

// The SAS Online Shopping login is kept in session storage: in memory, gone when Safari closes.
const keepShoppingToken = (shoppingToken) =>
  tokenExpiry(shoppingToken)
    ? api.storage.session.set({ shoppingToken })
    : api.storage.session.remove("shoppingToken");

const readShoppingToken = async () => (await api.storage.session.get("shoppingToken")).shoppingToken;

const requestClick = (token, shopId, market) => {
  const { language, country } = config.loyaltyKeyLocales[market];
  const body = new FormData();
  body.append("filter[shop_uuid]", shopId);
  body.append("filter[country]", country);
  body.append("filter[language]", language);
  body.append("filter[channel]", "SAS");
  return fetch(`${config.loyaltyKeyApi}/clicks/generate`, {
    method: "POST",
    credentials: "omit",
    signal: AbortSignal.timeout(EBCampaigns.FETCH_TIMEOUT_MS),
    headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID(), Accept: "application/json" },
    body,
  });
};

// The landing is where the affiliate link's HTTP redirects end: the partner's
// own page, carrying the parameters its tracking reads.
const followLink = (link) =>
  fetch(link, { credentials: "omit", signal: AbortSignal.timeout(EBCampaigns.FETCH_TIMEOUT_MS) })
    .then((landing) => landing.url)
    .catch(() => undefined);

// `link` is missing when Loyalty Key refused the click, `landing` when the link could not be followed.
const createClick = async ({ shopId }) => {
  const token = await readShoppingToken();
  const response = token && (await requestClick(token, shopId, await EBCampaigns.getMarket()));
  // No login, or one that Loyalty Key no longer accepts.
  if (!response || response.status === 401) {
    await keepShoppingToken();
    return { status: 401 };
  }
  const body = await response.json().catch(() => null);
  const link = body?.data?.[0]?.affiliate_url;
  return { status: response.status, link, landing: link && (await followLink(link)) };
};

const handlers = {
  "refresh-campaigns": ({ market, force }) => refreshCampaigns(market, force),
  "report-permissions": ({ origin, force }) => void reportGrantsToApp(origin, force),
  "get-permissions": readGrants,
  "sync-reset": applyResetsFromApp,
  "stamp-tutorial": ({ step }) => stampTutorial(step),
  "reset-tutorial": () => setTutorial({}),
  reset: resetAppAndExtension,
  "keep-shopping-token": ({ token }) => keepShoppingToken(token),
  "shopping-login": async () => tokenExpiry(await readShoppingToken()),
  "create-click": createClick,
  // Whether it opened. Safari does not pass a rejection on to the page that asked.
  "open-popup": () =>
    api.action.openPopup().then(
      () => true,
      () => false,
    ),
};

api.runtime.onMessage.addListener((message) => handlers[message?.type]?.(message));
api.runtime.onInstalled.addListener(async () => {
  // A new build makes its lists again. `feed.*` is what versions before API v1 stored.
  const lists = EBCampaigns.MARKETS.flatMap((market) => [`matchIndex.${market}`, `campaigns.${market}`, `feed.${market}`]);
  await api.storage.local.remove(["reportedPermissions", "reportedAt", ...lists]);
  await refreshCampaigns(await EBCampaigns.getMarket());
});
api.permissions.onAdded?.addListener(() => reportGrantsToApp());
api.permissions.onRemoved?.addListener(() => reportGrantsToApp());
// Safari starts the background as soon as the extension is turned on, before any
// page loads: the app's Setup hears about it right away.
reportGrantsToApp();
