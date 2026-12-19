importScripts("match.js", "campaigns.js");

const api = globalThis.browser || globalThis.chrome;

// Dev only, and optional: a build without the file must still start.
try {
  importScripts("dev-background.js");
} catch (e) {}

const ALL_SITES_PATTERNS = [["*://*/*"], ["https://*/*", "http://*/*"], ["<all_urls>"]];
const TUTORIAL_STEPS = ["badgeTapped", "activateTapped", "returned", "finished", "dismissed"];

const sendToApp = (message) => api.runtime.sendNativeMessage("application.id", message);

const readGrants = async () => {
  const granted = await Promise.all(
    ALL_SITES_PATTERNS.map((origins) => api.permissions.contains({ origins }).catch(() => false)),
  );
  return { hasAllUrls: granted.includes(true) };
};

const reportGrantsToApp = async (origin = "", evenIfUnchanged = false) => {
  const grants = await readGrants();
  const fingerprint = JSON.stringify(grants);
  try {
    const { reportedPermissions } = await api.storage.local.get("reportedPermissions");
    if (!evenIfUnchanged && reportedPermissions === fingerprint) return;
    await sendToApp({ type: "host-permission-ping", origin, ...grants, timestamp: Date.now() });
    await api.storage.local.set({ reportedPermissions: fingerprint });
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

const handlers = {
  "refresh-campaigns": ({ market, force }) => refreshCampaigns(market, force),
  "report-permissions": ({ origin, force }) => void reportGrantsToApp(origin, force),
  "get-permissions": readGrants,
  "sync-reset": applyResetsFromApp,
  "stamp-tutorial": ({ step }) => stampTutorial(step),
  "reset-tutorial": () => setTutorial({}),
  reset: resetAppAndExtension,
};

api.runtime.onMessage.addListener((message) => handlers[message?.type]?.(message));
api.runtime.onInstalled.addListener(async () => {
  // A new build makes its lists again. `feed.*` is what versions before API v1 stored.
  const lists = EBCampaigns.MARKETS.flatMap((market) => [`matchIndex.${market}`, `campaigns.${market}`, `feed.${market}`]);
  await api.storage.local.remove(["reportedPermissions", ...lists]);
  await refreshCampaigns(await EBCampaigns.getMarket());
});
api.permissions.onAdded?.addListener(() => reportGrantsToApp());
api.permissions.onRemoved?.addListener(() => reportGrantsToApp());
