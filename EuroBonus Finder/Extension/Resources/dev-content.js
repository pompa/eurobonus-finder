// Dev only: answers the Dev page's "Page cookie events" check from inside the page.
(() => {
  const api = globalThis.browser || globalThis.chrome;
  const SAS_HOST = "onlineshopping.flysas.com";
  const CHANGE_EVENT_WAIT_MS = 1000;

  const diagnosePage = async () => {
    const hasCookieStore = typeof cookieStore !== "undefined";
    const changeEventFired =
      hasCookieStore &&
      (await new Promise((resolve) => {
        cookieStore.addEventListener("change", () => resolve(true), { once: true });
        document.cookie = "ebfinder_diag=1; max-age=5; path=/";
        setTimeout(() => resolve(false), CHANGE_EVENT_WAIT_MS);
      }));
    const cookieNames = document.cookie.split("; ").map((cookie) => cookie.split("=")[0]);
    return { host: location.hostname, hasCookieStore, changeEventFired, cookieNames };
  };

  if (location.hostname === SAS_HOST) {
    const token = document.cookie.match(/(?:^|;\s*)TOKEN=([^;]+)/)?.[1];
    if (token) api.storage.local.set({ devSasToken: decodeURIComponent(token) });
    else api.storage.local.remove("devSasToken");
  }

  api.runtime.onMessage.addListener((message) =>
    message?.type === "ebfinder-diagnose-page" ? diagnosePage() : undefined,
  );
})();
