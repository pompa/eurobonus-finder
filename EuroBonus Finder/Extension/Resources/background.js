importScripts("match.js", "campaigns.js");

const api = globalThis.browser || globalThis.chrome;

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

// One fetch per Market at a time, however many pages ask.
const refreshes = {};
const refreshCampaigns = (market, force) =>
  (refreshes[market] ??= EBCampaigns.refresh(market, force).finally(() => delete refreshes[market]));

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
  // `feed.*` is the list that versions before API v1 stored.
  await api.storage.local.remove(["reportedPermissions", "feed.se", "feed.no", "feed.dk", "feed.fi"]);
  await refreshCampaigns(await EBCampaigns.getMarket());
});
api.permissions.onAdded?.addListener(() => reportGrantsToApp());
api.permissions.onRemoved?.addListener(() => reportGrantsToApp());
