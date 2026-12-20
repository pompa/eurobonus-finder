(async function () {
  const api = globalThis.browser || globalThis.chrome;
  const { t } = EBCampaigns;
  const statusEl = document.getElementById("status");
  const ctaEl = document.getElementById("cta");
  const listEl = document.getElementById("match-list");

  const EB_ICON = `<img class="eb-icon" src="images/icon-128.png" alt="" width="40" height="40">`;
  const titled = (title, description) => `<div><strong>${title}</strong>${description}</div>`;

  const showEmpty = (html) => {
    statusEl.className = "empty";
    statusEl.innerHTML = html;
  };

  const showMatches = (matches, market) => {
    statusEl.hidden = true;
    listEl.hidden = false;
    listEl.innerHTML = matches
      .map(
        (campaign) => `
          <li>
            <a href="${campaign.url}" target="_blank" rel="noopener noreferrer">
              <span>${campaign.name}<small>${t("pointsShort", { count: EBCampaigns.effectivePoints(campaign) })} ${EBCampaigns.suffix(campaign, market, true)}</small></span>
              <span aria-hidden="true">›</span>
            </a>
          </li>`,
      )
      .join("");
  };

  const showPartner = (campaign, market, tabUrl) => {
    const points = `<b>${t("points", { count: EBCampaigns.effectivePoints(campaign) })}</b>`;
    statusEl.className = "card";
    statusEl.innerHTML =
      EB_ICON +
      titled(
        t("bannerTitle", { name: campaign.name }),
        `${t("earn", { points, suffix: EBCampaigns.suffix(campaign, market) })}.`,
      );
    ctaEl.textContent = t("cta");
    ctaEl.href = campaign.url;
    ctaEl.hidden = false;
    ctaEl.addEventListener("click", () => EBCampaigns.storePendingReturn(campaign.partnerId, tabUrl));
  };

  const showSetupNoticeUnlessGranted = async () => {
    const grants = await api.runtime.sendMessage({ type: "get-permissions" });
    if (!grants || grants.hasAllUrls) return;
    const noticeEl = document.getElementById("setup-notice");
    noticeEl.href = EBCampaigns.appURL("extension");
    noticeEl.innerHTML = titled(t("popupSetupTitle"), t("popupSetupDesc"));
    noticeEl.hidden = false;
  };

  showEmpty(t("popupSearching"));
  document.getElementById("credit").textContent = t("popupCredit");
  showSetupNoticeUnlessGranted().catch(() => {});

  await EBCampaigns.refreshMarketFromApp();
  const market = await EBCampaigns.getMarket();
  const regionName = new Intl.DisplayNames([api.i18n.getUILanguage()], { type: "region" }).of(market.toUpperCase());
  document.getElementById("region").textContent = t("popupRegion", { region: regionName });

  const [tab] = await api.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  if (!tab || !tab.url) return showEmpty(t("popupNoTab"));

  // The popup can wait for a refresh; a page cannot.
  const stored = async () => {
    const index = await EBCampaigns.loadIndex(market);
    const campaigns = index && (await EBCampaigns.loadCampaigns(market, index));
    return campaigns ? { index, campaigns } : null;
  };
  let list = await stored();
  if (!list) {
    await api.runtime.sendMessage({ type: "refresh-campaigns", market }).catch(() => {});
    list = await stored();
  }
  if (!list) return showEmpty(t("popupFeedError"));
  const { index, campaigns } = list;

  if (new URL(tab.url).hostname.includes("google.")) {
    const response = await api.tabs.sendMessage(tab.id, { type: "ebfinder-detected" }).catch(() => null);
    const matches = ((response && response.matches) || []).map((position) => campaigns[position]).filter(Boolean);
    if (matches.length) return showMatches(matches, market);
    return showEmpty(titled(t("popupGoogleTitle"), t("popupGoogleNone")));
  }

  const campaign = campaigns[matchUrl(index, tab.url)];
  if (!campaign) return showEmpty(titled(t("popupNotPartnerTitle"), t("popupNotPartnerDesc")));
  showPartner(campaign, market, tab.url);
})();
