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

  const showPartner = (campaign, market) => {
    const points = `<b>${t("points", { count: EBCampaigns.pointsText(campaign) })}</b>`;
    statusEl.className = "card";
    statusEl.innerHTML =
      EB_ICON +
      titled(
        t("bannerTitle", { name: escapeHtml(campaign.name) }),
        `${t("earn", { points, suffix: EBCampaigns.suffix(campaign, market) })}.`,
      );
  };

  // Unknown when the page does not answer: the extension has no access there, or it was open before the extension.
  const readState = async (campaign, tabId) => {
    const cookies = await api.tabs.sendMessage(tabId, { type: "ebfinder-affiliate-cookies" }).catch(() => null);
    return cookies ? EBCampaigns.readActivationState(campaign, cookies.length > 0) : "unknown";
  };

  const activationTime = async (campaign) => {
    const activatedAt = await EBCampaigns.getActivatedAt(campaign.partnerId);
    if (!activatedAt) return "";
    const format = { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" };
    return new Date(activatedAt).toLocaleString(api.i18n.getUILanguage(), format);
  };

  // As the pill does it: through the affiliate link, which leads back to the page the user was on.
  const activateInTab = async (campaign, tab) => {
    const [click] = await Promise.all([
      api.runtime.sendMessage({ type: "create-click", shopId: campaign.partnerId }).catch(() => undefined),
      EBCampaigns.storePendingReturn(campaign.partnerId, tab.url),
      api.runtime.sendMessage({ type: "stamp-tutorial", step: "activateTapped" }).catch(() => undefined),
    ]);
    await api.tabs.update(tab.id, { url: click?.link || campaign.url });
  };

  // Whether points are activated in this shop, and the button for what to do next.
  const showActivation = async (campaign, tab) => {
    const state = await readState(campaign, tab.id);
    const time = await activationTime(campaign);
    const [title, description, action] = {
      activated: [t("bannerActivated"), t("popupActivatedDesc", { time }), t("popupTerms")],
      cookiesNeeded: [t("popupCookiesTitle"), t("popupCookiesDesc"), t("pillCookiesNeeded")],
      ready: [t("popupReadyTitle"), t("popupReadyDesc"), t("activate")],
      loginRequired: [t("popupReadyTitle"), t("popupLoginDesc"), t("cta")],
      unknown: [null, null, t("cta")],
    }[state];
    if (title) {
      const activationEl = document.getElementById("activation");
      activationEl.dataset.state = state;
      activationEl.innerHTML = titled(title, description);
      activationEl.hidden = false;
    }
    ctaEl.textContent = action;
    ctaEl.href = campaign.url;
    ctaEl.classList.toggle("btn-primary", state !== "activated");
    ctaEl.classList.toggle("btn-secondary", state === "activated");
    ctaEl.hidden = false;
    // Activated: the button only shows the shop's page at SAS.
    if (state === "activated") return;
    ctaEl.addEventListener("click", async (event) => {
      // Goes to the shop's page at SAS, where the user logs in.
      if (state === "loginRequired" || state === "unknown") {
        return EBCampaigns.storePendingReturn(campaign.partnerId, tab.url);
      }
      event.preventDefault();
      // The shop's own cookie banner comes back, where we know how. Otherwise the user activates again.
      const reopened =
        state === "cookiesNeeded" &&
        (await api.tabs.sendMessage(tab.id, { type: "ebfinder-reopen-consent" }).catch(() => false));
      if (!reopened) await activateInTab(campaign, tab);
      window.close();
    });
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
  showPartner(campaign, market);
  await showActivation(campaign, tab);
})();
