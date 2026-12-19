(async function () {
  const api = globalThis.browser || globalThis.chrome;

  const render = async () => {
    const { tutorial = {}, lastResetAt } = await api.storage.local.get(["tutorial", "lastResetAt"]);
    document.getElementById("tutorial").textContent = JSON.stringify(tutorial, null, 2);
    document.getElementById("last-reset").textContent = lastResetAt ? new Date(lastResetAt).toLocaleString() : "never";
  };

  for (const button of document.querySelectorAll("button[data-message]")) {
    button.addEventListener("click", async () => {
      await api.runtime.sendMessage({ type: button.dataset.message, step: button.dataset.step });
      await render();
    });
  }

  await render();

  const [tab] = await api.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  const market = await EBCampaigns.getMarket();
  const stored = await EBCampaigns.load(market);
  const campaign = stored?.campaigns[matchUrl(stored.index, tab?.url)];
  document.getElementById("partner").textContent = campaign ? campaign.name : "none";

  // Hosts and parameter names only: click ids stay off the page.
  const describeUrl = (href) => {
    const url = new URL(href);
    return { host: url.hostname, params: [...url.searchParams.keys()] };
  };

  const checks = {
    login: async () => {
      const login = await api.runtime.sendMessage({ type: "shopping-login" });
      return login ? { expires: new Date(login.expiresAt).toISOString() } : "not logged in";
    },
    cookies: () => api.tabs.sendMessage(tab.id, { type: "ebfinder-affiliate-cookies" }),
    click: async () => {
      const click = await api.runtime.sendMessage({ type: "create-click", shopId: campaign.partnerId, market });
      if (!click.link) return click;
      return { status: click.status, link: describeUrl(click.link), landing: describeUrl(click.landing) };
    },
  };

  const resultEl = document.getElementById("check-result");
  for (const button of document.querySelectorAll("button[data-check]")) {
    const check = button.dataset.check;
    button.addEventListener("click", async () => {
      button.disabled = true;
      resultEl.textContent = `${check}…`;
      const result = await checks[check]().catch(() => "failed");
      resultEl.textContent = `${check}: ${JSON.stringify(result, null, 2)}`;
      button.disabled = false;
    });
  }
})();
