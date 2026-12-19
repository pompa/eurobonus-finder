(async function () {
  const api = globalThis.browser || globalThis.chrome;

  const DIAGNOSTICS_ENABLED_KEY = "devDiagnostics";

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

  const enabledEl = document.getElementById("diagnostics-enabled");
  const stored = await api.storage.local.get(DIAGNOSTICS_ENABLED_KEY);
  enabledEl.checked = !!stored[DIAGNOSTICS_ENABLED_KEY];
  enabledEl.addEventListener("change", () => api.storage.local.set({ [DIAGNOSTICS_ENABLED_KEY]: enabledEl.checked }));

  const [tab] = await api.tabs.query({ active: true, currentWindow: true }).catch(() => []);

  const partnerOnTab = async () => {
    const market = await EBFeed.getMarket();
    const shops = await EBFeed.loadFeed(market);
    const shopKey = shops && tab?.url ? EBFeed.matchKey(tab.url, shops) : null;
    return shopKey ? { market, shop: shops[shopKey] } : null;
  };
  const partner = partnerOnTab();

  const runCheck = async (check) => {
    if (check === "pageCookies") {
      const reply = tab && (await api.tabs.sendMessage(tab.id, { type: "ebfinder-diagnose-cookies" }).catch(() => null));
      return reply || { error: "no reply from the page" };
    }
    const { market, shop } = (await partner) || {};
    const reply = await api.runtime.sendMessage({ type: "diagnose", check, shopId: shop?.id, market }).catch(() => null);
    return reply || { error: "no reply from the background script" };
  };

  const diagnosticsEl = document.getElementById("diagnostics");
  const clickButton = document.querySelector('button[data-diagnose="click"]');
  for (const button of document.querySelectorAll("button[data-diagnose]")) {
    const check = button.dataset.diagnose;
    button.addEventListener("click", async () => {
      button.disabled = true;
      diagnosticsEl.textContent = `${check}…`;
      diagnosticsEl.textContent = `${check}: ${JSON.stringify(await runCheck(check), null, 2)}`;
      button.disabled = false;
    });
  }

  const found = await partner;
  document.getElementById("diagnose-partner").textContent = found ? found.shop.name : "none";
  clickButton.disabled = !found;
})();
