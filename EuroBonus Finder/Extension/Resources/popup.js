(async function () {
  const api = globalThis.browser || globalThis.chrome;
  const { t } = EBFeed;
  const statusEl = document.getElementById("status");
  const ctaEl = document.getElementById("cta");
  const listEl = document.getElementById("match-list");

  const EB_ICON = `<img class="eb-icon" src="images/icon-128.png" alt="" width="40" height="40">`;
  const titled = (title, description) => `<div><strong>${title}</strong>${description}</div>`;

  const showEmpty = (html) => {
    statusEl.className = "empty";
    statusEl.innerHTML = html;
  };

  const showMatches = (keys, shops, market) => {
    statusEl.hidden = true;
    listEl.hidden = false;
    listEl.innerHTML = keys
      .map((key) => shops[key])
      .filter(Boolean)
      .map(
        (shop) => `
          <li>
            <a href="${shop.url}" target="_blank" rel="noopener noreferrer">
              <span>${shop.name}<small>${t("pointsShort", { count: EBFeed.effectivePoints(shop) })} ${EBFeed.suffix(shop, market, true)}</small></span>
              <span aria-hidden="true">›</span>
            </a>
          </li>`,
      )
      .join("");
  };

  const showPartner = (shopKey, shop, market, tabUrl) => {
    const points = `<b>${t("points", { count: EBFeed.effectivePoints(shop) })}</b>`;
    statusEl.className = "card";
    statusEl.innerHTML =
      EB_ICON +
      titled(t("bannerTitle", { name: shop.name }), `${t("earn", { points, suffix: EBFeed.suffix(shop, market) })}.`);
    ctaEl.textContent = t("cta");
    ctaEl.href = shop.url;
    ctaEl.hidden = false;
    ctaEl.addEventListener("click", () => EBFeed.storePendingReturn(shopKey, tabUrl));
  };

  const showSetupNoticeUnlessGranted = async () => {
    const grants = await api.runtime.sendMessage({ type: "get-permissions" });
    if (!grants || grants.hasAllUrls) return;
    const noticeEl = document.getElementById("setup-notice");
    noticeEl.href = EBFeed.appURL("extension");
    noticeEl.innerHTML = titled(t("popupSetupTitle"), t("popupSetupDesc"));
    noticeEl.hidden = false;
  };

  showEmpty(t("popupSearching"));
  document.getElementById("credit").textContent = t("popupCredit");
  showSetupNoticeUnlessGranted().catch(() => {});

  await EBFeed.refreshMarketFromApp();
  const market = await EBFeed.getMarket();
  const regionNames = new Intl.DisplayNames([api.i18n.getUILanguage()], { type: "region" });
  const regionName = regionNames.of(market.toUpperCase());
  document.getElementById("region").textContent = t("popupRegion", { region: regionName });

  const [tab] = await api.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  if (!tab || !tab.url) return showEmpty(t("popupNoTab"));

  const shops = await EBFeed.loadFeed(market);
  if (!shops) return showEmpty(t("popupFeedError"));

  if (new URL(tab.url).hostname.includes("google.")) {
    const response = await api.tabs.sendMessage(tab.id, { type: "ebfinder-detected" }).catch(() => null);
    const matches = (response && response.matches) || [];
    if (matches.length) return showMatches(matches, shops, market);
    return showEmpty(titled(t("popupGoogleTitle"), t("popupGoogleNone")));
  }

  const shopKey = EBFeed.matchKey(tab.url, shops);
  if (!shopKey) {
    const elsewhere = await EBFeed.partnerElsewhere(tab.url, market);
    if (!elsewhere) return showEmpty(titled(t("popupNotPartnerTitle"), t("popupNotPartnerDesc")));
    const regions = new Intl.ListFormat([api.i18n.getUILanguage()], { type: "conjunction" }).format(
      elsewhere.markets.map((m) => regionNames.of(m.toUpperCase())),
    );
    return showEmpty(
      titled(
        t("popupElsewhereTitle", { name: elsewhere.name, regions }),
        t("popupElsewhereDesc", { region: regionName }),
      ),
    );
  }
  showPartner(shopKey, shops[shopKey], market, tab.url);
})();
