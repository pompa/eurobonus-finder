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

  const partnerOnTab = async () => {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    const market = await EBFeed.getMarket();
    const shops = await EBFeed.loadFeed(market);
    const shopKey = shops && tab?.url ? EBFeed.matchKey(tab.url, shops) : null;
    return shopKey ? { market, shop: shops[shopKey] } : null;
  };

  const partner = await partnerOnTab();
  document.getElementById("diagnose-partner").textContent = partner ? partner.shop.name : "none";

  const diagnosticsEl = document.getElementById("diagnostics");
  for (const button of document.querySelectorAll("button[data-diagnose]")) {
    const check = button.dataset.diagnose;
    button.disabled = check === "click" && !partner;
    button.addEventListener("click", async () => {
      diagnosticsEl.textContent = `${check}…`;
      const result = await api.runtime
        .sendMessage({ type: "diagnose", check, shopId: partner?.shop.id, market: partner?.market })
        .catch((error) => ({ error: String(error) }));
      diagnosticsEl.textContent = `${check}: ${JSON.stringify(result, null, 2)}`;
    });
  }

  await render();
})();
