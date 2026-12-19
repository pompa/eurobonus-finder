// Dev only: the background half of the Dev page's "Activation diagnostics".
// background.js loads it with importScripts and carries on without it.
(() => {
  const api = globalThis.browser || globalThis.chrome;

  // Loyalty Key runs the platform behind SAS Online Shopping.
  const LOYALTY_KEY_API = "https://onlineshopping.loyaltykey.com/api/v1";
  // Finland only exists upstream in English.
  const MARKET_LOCALES = {
    se: { language: "sv", country: "SE" },
    no: { language: "nb", country: "NO" },
    dk: { language: "da", country: "DK" },
    fi: { language: "en", country: "FI" },
  };
  const ENABLED_KEY = "devDiagnostics";
  const TOKEN_KEY = "devShoppingToken";
  const REQUEST_TIMEOUT_MS = 15000;

  // The login token only ever lives in session storage: memory, never disk.
  const readShoppingToken = async () => (await api.storage.session.get(TOKEN_KEY))[TOKEN_KEY] || null;
  const keepShoppingToken = (token) =>
    token ? api.storage.session.set({ [TOKEN_KEY]: token }) : api.storage.session.remove(TOKEN_KEY);

  const tokenTimes = (token) => {
    try {
      const { iat, exp } = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (!Number.isFinite(iat) || !Number.isFinite(exp)) return null;
      return {
        issued: new Date(iat * 1000).toISOString(),
        expires: new Date(exp * 1000).toISOString(),
        expired: Date.now() >= exp * 1000,
      };
    } catch (e) {
      return null;
    }
  };

  const requestClick = (token, shopId, { language, country }) => {
    const body = new FormData();
    body.append("filter[shop_uuid]", shopId);
    body.append("filter[country]", country);
    body.append("filter[language]", language);
    body.append("filter[channel]", "SAS");
    return fetch(`${LOYALTY_KEY_API}/clicks/generate`, {
      method: "POST",
      credentials: "omit",
      headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID(), Accept: "application/json" },
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  };

  // Hosts and parameter names only: click ids and the token never reach the Dev
  // page. For the same reason every failure below is a fixed string, never an
  // error's own message, which can quote the link or the response.
  const describeUrl = (href) => {
    if (!URL.canParse(href)) return null;
    const url = new URL(href);
    return { host: url.hostname, params: [...url.searchParams.keys()] };
  };

  const checks = {
    shoppingLogin: async () => {
      const token = await readShoppingToken();
      if (!token) return { found: false };
      return { found: true, ...(tokenTimes(token) || { readable: false }) };
    },
    click: async ({ shopId, market }) => {
      const locale = MARKET_LOCALES[market];
      if (!shopId || !locale) return { error: "no partner on this tab" };
      const token = await readShoppingToken();
      if (!token) return { error: "no login in memory" };
      if (tokenTimes(token)?.expired) return { error: "login expired" };

      const response = await requestClick(token, shopId, locale).catch(() => null);
      if (!response) return { error: "click request failed: network, timeout or no access to the site" };
      if (!response.ok) return { status: response.status, error: "click request rejected" };
      const link = await response.json().then(
        (reply) => reply?.data?.[0]?.affiliate_url,
        () => null,
      );
      const describedLink = typeof link === "string" ? describeUrl(link) : null;
      if (!describedLink) return { status: response.status, error: "no affiliate link in the reply" };

      // Only HTTP redirects are followed. A network that hops with script or a
      // meta refresh ends on its own page, not the partner's.
      const end = await fetch(link, { credentials: "omit", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }).catch(
        () => null,
      );
      if (!end) {
        return {
          status: response.status,
          link: describedLink,
          error: "following the link failed: network, timeout or no access to a site on the way",
        };
      }
      return {
        status: response.status,
        link: describedLink,
        redirectEnd: { status: end.status, redirected: end.redirected, ...describeUrl(end.url) },
      };
    },
  };

  api.runtime.onMessage.addListener((message) => {
    if (message?.type === "dev-shopping-token") return void keepShoppingToken(message.token);
    if (message?.type !== "diagnose" || !checks[message.check]) return undefined;
    return checks[message.check](message).catch((error) => ({ error: error?.name || "Error" }));
  });

  api.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[ENABLED_KEY] && !changes[ENABLED_KEY].newValue) keepShoppingToken(null);
  });
})();
