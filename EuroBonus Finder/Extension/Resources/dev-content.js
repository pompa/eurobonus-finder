// Dev only: the page half of the Dev page's "Activation diagnostics". It answers
// the "Page cookies" check and, only while diagnostics are switched on, passes
// the SAS Online Shopping login token to the background script.
(() => {
  const api = globalThis.browser || globalThis.chrome;

  const ENABLED_KEY = "devDiagnostics";
  const TEST_COOKIE = "ebfinder_diag";
  const CHANGE_EVENT_WAIT_MS = 1000;
  const AFFILIATE_COOKIE_NAME = /^(awc|_aw_(sn|m)_\d+|IR_\d+|at_gd|tduid.*)$/i;
  const hasCookieStore = typeof cookieStore !== "undefined";

  const cookieNames = () =>
    document.cookie
      .split("; ")
      .map((cookie) => cookie.split("=")[0])
      .filter(Boolean);

  const testCookieChangeEvent = () =>
    new Promise((resolve) => {
      const listening = new AbortController();
      const finish = (fired) => {
        listening.abort();
        clearTimeout(timeout);
        document.cookie = `${TEST_COOKIE}=; max-age=0; path=/`;
        resolve(fired);
      };
      const timeout = setTimeout(() => finish(false), CHANGE_EVENT_WAIT_MS);
      cookieStore.addEventListener(
        "change",
        (event) => {
          if (event.changed.some((cookie) => cookie.name === TEST_COOKIE)) finish(true);
        },
        { signal: listening.signal },
      );
      document.cookie = `${TEST_COOKIE}=1; max-age=5; path=/`;
    });

  const diagnosePageCookies = async () => {
    const names = cookieNames();
    return {
      host: location.hostname,
      hasCookieStore,
      changeEventFired: hasCookieStore && (await testCookieChangeEvent()),
      total: names.length,
      affiliate: names.filter((name) => AFFILIATE_COOKIE_NAME.test(name)),
    };
  };

  api.runtime.onMessage.addListener((message) =>
    message?.type === "ebfinder-diagnose-cookies" ? diagnosePageCookies() : undefined,
  );

  if (location.hostname !== EBFeed.SAS_SHOPPING_HOST) return;

  const shoppingToken = () => {
    try {
      const value = document.cookie.match(/(?:^|;\s*)TOKEN=([^;]+)/)?.[1];
      return value ? decodeURIComponent(value) : null;
    } catch (e) {
      return null;
    }
  };

  const passTokenToBackground = async () => {
    const { [ENABLED_KEY]: enabled } = await api.storage.local.get(ENABLED_KEY);
    if (enabled) api.runtime.sendMessage({ type: "dev-shopping-token", token: shoppingToken() }).catch(() => {});
  };

  passTokenToBackground();
  api.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[ENABLED_KEY]) passTokenToBackground();
  });
  if (hasCookieStore) {
    cookieStore.addEventListener("change", (event) => {
      if ([...event.changed, ...event.deleted].some((cookie) => cookie.name === "TOKEN")) passTokenToBackground();
    });
  }
})();
