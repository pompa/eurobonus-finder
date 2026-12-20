(async function () {
  const api = globalThis.browser || globalThis.chrome;
  const { t } = EBCampaigns;
  const statusEl = document.getElementById("status");
  const ctaEl = document.getElementById("cta");
  const listEl = document.getElementById("match-list");

  const EB_ICON = `<img class="eb-icon" src="images/icon-128.png" alt="" width="40" height="40">`;
  const titled = (title, description) => `<div><strong>${title}</strong>${description}</div>`;
  const escapeHtml = (text) => text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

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
            <a href="${escapeHtml(campaign.url)}" target="_blank" rel="noopener noreferrer">
              <span>${escapeHtml(campaign.name)}<small>${t("pointsShort", { count: EBCampaigns.pointsText(campaign) })} ${EBCampaigns.suffix(campaign, market, true)}</small></span>
              <span aria-hidden="true">›</span>
            </a>
          </li>`,
      )
      .join("");
  };

  const showPartner = (campaign, market, tabUrl) => {
    const points = `<b>${t("points", { count: EBCampaigns.pointsText(campaign) })}</b>`;
    statusEl.className = "card";
    statusEl.innerHTML =
      EB_ICON +
      titled(
        t("bannerTitle", { name: escapeHtml(campaign.name) }),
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
  document.getElementById("dev").hidden = !EBCampaigns.config.devBuild;
  showSetupNoticeUnlessGranted().catch(() => {});

  await EBCampaigns.refreshMarketFromApp();
  const market = await EBCampaigns.getMarket();
  const regionName = new Intl.DisplayNames([api.i18n.getUILanguage()], { type: "region" }).of(market.toUpperCase());
  document.getElementById("region").textContent = t("popupRegion", { region: regionName });

  const [tab] = await api.tabs.query({ active: true, currentWindow: true }).catch(() => []);
  if (!tab || !tab.url) return showEmpty(t("popupNoTab"));

  // The popup can wait for a refresh; a page cannot.
  let stored = await EBCampaigns.load(market);
  if (!stored) {
    await api.runtime.sendMessage({ type: "refresh-campaigns", market, force: true }).catch(() => {});
    stored = await EBCampaigns.load(market);
  }
  if (!stored) return showEmpty(t("popupListError"));
  const { index, campaigns } = stored;

  if (new URL(tab.url).hostname.includes("google.")) {
    const response = await api.tabs.sendMessage(tab.id, { type: "ebfinder-detected" }).catch(() => null);
    const onPage = new Set((response && response.matches) || []);
    const matches = campaigns.filter((campaign) => onPage.has(campaign.partnerId));
    if (matches.length) return showMatches(matches, market);
    return showEmpty(titled(t("popupGoogleTitle"), t("popupGoogleNone")));
  }

  const campaign = campaigns[matchUrl(index, tab.url)];
  if (!campaign) return showEmpty(titled(t("popupNotPartnerTitle"), t("popupNotPartnerDesc")));
  showPartner(campaign, market, tab.url);
})();
