// Dev only: the checks behind the Dev page's "Activation diagnostics".
// Loaded by background.js through importScripts, so it shares its scope.
(() => {
  const SAS_API = "https://onlineshopping.loyaltykey.com/api/v1";
  const MARKET_LOCALES = {
    se: { language: "sv", country: "SE" },
    no: { language: "nb", country: "NO" },
    dk: { language: "da", country: "DK" },
    fi: { language: "en", country: "FI" },
  };
  const TRACKING_COOKIE = /^(awc|_aw_(sn|m)_\d+|IR_\d+|at_gd|tduid.*)$/i;

  // The cookies API returns nothing in Safari on iOS, so dev-content.js copies the
  // token here from the page's own cookie whenever SAS Online Shopping is open.
  const readSasToken = async () => (await api.storage.local.get("devSasToken")).devSasToken || null;

  const decodeJwt = (token) => JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));

  const createClick = (token, shopId, market) => {
    const { language, country } = MARKET_LOCALES[market];
    const body = new FormData();
    body.append("filter[shop_uuid]", shopId);
    body.append("filter[country]", country);
    body.append("filter[language]", language);
    body.append("filter[channel]", "SAS");
    return fetch(`${SAS_API}/clicks/generate`, {
      method: "POST",
      credentials: "omit",
      headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID(), Accept: "application/json" },
      body,
    });
  };

  const activeTab = async () => (await api.tabs.query({ active: true, currentWindow: true }))[0];

  // Hosts and parameter names only: click ids and the token never reach the Dev page.
  const describeUrl = (href) => {
    const url = new URL(href);
    return { host: url.hostname, params: [...url.searchParams.keys()] };
  };

  const checks = {
    token: async () => {
      const token = await readSasToken();
      if (!token) return { found: false };
      const { iat, exp } = decodeJwt(token);
      return {
        found: true,
        issued: new Date(iat * 1000).toISOString(),
        expires: new Date(exp * 1000).toISOString(),
        expired: Date.now() >= exp * 1000,
      };
    },
    click: async ({ shopId, market }) => {
      const token = await readSasToken();
      if (!token) return { error: "no token" };
      const response = await createClick(token, shopId, market);
      const link = response.ok ? (await response.json()).data?.[0]?.affiliate_url : null;
      if (!link) return { status: response.status };
      const landing = await fetch(link, { credentials: "omit" });
      return {
        status: response.status,
        link: describeUrl(link),
        landing: { status: landing.status, redirected: landing.redirected, ...describeUrl(landing.url) },
      };
    },
    cookies: async () => {
      const tab = await activeTab();
      if (!tab?.url) return { error: "no tab url" };
      const cookies = await api.cookies.getAll({ url: tab.url });
      return {
        host: new URL(tab.url).hostname,
        total: cookies.length,
        httpOnly: cookies.filter((cookie) => cookie.httpOnly).length,
        tracking: cookies.map((cookie) => cookie.name).filter((name) => TRACKING_COOKIE.test(name)),
        hasOnChanged: !!api.cookies.onChanged,
      };
    },
    page: async () => {
      const tab = await activeTab();
      const page = await api.tabs.sendMessage(tab.id, { type: "ebfinder-diagnose-page" });
      if (!page) return { error: "no reply from the page" };
      const { cookieNames, ...rest } = page;
      return { ...rest, total: cookieNames.length, tracking: cookieNames.filter((name) => TRACKING_COOKIE.test(name)) };
    },
  };

  api.runtime.onMessage.addListener((message) => {
    if (message?.type !== "diagnose" || !checks[message.check]) return undefined;
    return checks[message.check](message).catch((error) => ({ error: String(error) }));
  });
})();
