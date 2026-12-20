(async function () {
  const api = globalThis.browser || globalThis.chrome;
  const { t, config } = EBCampaigns;

  const SAS_SHOP_BUTTON = "section.info-section div.info-wrapper button.button";
  const SAS_CONSENT_DIALOG_ID = "cookiescript_injected";
  const AFFILIATE_PARAMS = ["irclickid", "irgwc", "irpid", "awc", "awinmid", "awinaffid", "at_gd", "tap_a", "tap_s", "tduid", "afsrc", "ascsubtag"];
  const AFFILIATE_SOURCES = /impact|awin|adtraction|tradedoubler|cobiro|loyaltykey/;

  const PILL_ROOT_ID = "ebfinder-pill-root";
  const COACH_ROOT_ID = "ebfinder-coach-root";
  const HINT_ROOT_ID = "ebfinder-hint-root";
  const BADGE_CLASS = "ebfinder-badge";
  const DECORATED_ATTR = "data-ebfinder-decorated";
  const GOOGLE_VENDOR_LABEL = '[aria-label^="From "],[aria-label^="Från "],[aria-label^="Fra "]';

  const SAFARI_BARS_MINIMIZED_GROWTH = 20;
  const PILL_RISE_MS = 320;
  // Safari on a Mac. iPad Safari also says "Macintosh", but has touch points.
  const ON_MAC = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints === 0;
  // How long the Mac banner says "EuroBonus is enabled" before it leaves, and how long leaving takes.
  const BAR_ENABLED_MS = 5000;
  const BAR_LEAVE_MS = 320;
  const STYLESHEET_TIMEOUT_MS = 5000;
  const TUTORIAL_STEP_COUNT = 4;
  const COACH_GUTTER = 12;
  const COACH_ARROW_REACH = 18;
  const COACH_ARROW_INSET = 34;
  const SPOTLIGHT_PADDING = 6;
  const SPOTLIGHT_RADIUS = 16;

  const STYLES_URL = api.runtime.getURL("styles.css");
  const EB_ICON_URL = api.runtime.getURL("images/icon-128.png");
  const EB_MARK =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M13.1001 16.2001V7.40015H15.9222C16.4548 7.40015 16.8975 7.50072 17.25 7.70186C17.6054 7.89881 17.8703 8.1691 18.0448 8.51272C18.2235 8.85718 18.3126 9.24689 18.3119 9.68186C18.3119 10.0406 18.2543 10.3469 18.1391 10.6008C18.0233 10.8523 17.8685 11.0576 17.675 11.2168C17.4764 11.375 17.2557 11.4899 17.0232 11.5563V11.6417C17.2846 11.6585 17.5354 11.7541 17.7756 11.9284C18.0187 12.1002 18.2165 12.3441 18.3691 12.66C18.5231 12.9743 18.6001 13.3552 18.6001 13.8028C18.6001 14.2579 18.5075 14.6673 18.3224 15.031C18.1381 15.3914 17.8597 15.6763 17.4874 15.8859C17.1158 16.0954 16.6481 16.2001 16.0843 16.2001H13.1001ZM14.4354 14.8676H15.8713C16.3566 14.8676 16.706 14.7574 16.9194 14.5369C17.0239 14.4315 17.1072 14.2997 17.1633 14.1511C17.2194 14.0026 17.2469 13.841 17.2436 13.6783C17.2465 13.4284 17.1894 13.1826 17.0791 12.9696C16.9688 12.7566 16.8098 12.5852 16.6205 12.4752C16.3989 12.3461 16.1542 12.2827 15.9073 12.2904H14.4354V14.8676ZM14.4354 11.1427H15.7568C15.9872 11.1427 16.1945 11.0924 16.3789 10.9918C16.5603 10.9001 16.7143 10.7459 16.8209 10.549C16.9275 10.3522 16.9817 10.1219 16.9766 9.88803C16.9805 9.73009 16.9556 9.57301 16.9034 9.42761C16.8513 9.2822 16.7732 9.15193 16.6746 9.04575C16.4753 8.82533 16.1786 8.71512 15.7844 8.71512H14.4354V11.1427Z"/><path fill-rule="evenodd" d="M5.3999 7.40015V16.2001H10.8999V14.8638H6.92231V12.4627H10.5833V11.1251H6.92231V8.73649H10.8661V7.40015H5.3999Z"/><path fill-rule="evenodd" d="M3.42 3H20.58C21.2218 3 21.8374 3.25496 22.2912 3.7088C22.745 4.16264 23 4.77818 23 5.42V18.18C23 18.8218 22.745 19.4374 22.2912 19.8912C21.8374 20.345 21.2218 20.6 20.58 20.6H3.42C2.77818 20.6 2.16264 20.345 1.7088 19.8912C1.25496 19.4374 1 18.8218 1 18.18V5.42C1 4.77818 1.25496 4.16264 1.7088 3.7088C2.16264 3.25496 2.77818 3 3.42 3ZM3.42 4.65C3.21578 4.65 3.01993 4.73112 2.87553 4.87553C2.73112 5.01993 2.65 5.21578 2.65 5.42V18.18C2.65 18.3842 2.73112 18.5801 2.87553 18.7245C3.01993 18.8689 3.21578 18.95 3.42 18.95H20.58C20.7842 18.95 20.9801 18.8689 21.1245 18.7245C21.2689 18.5801 21.35 18.3842 21.35 18.18V5.42C21.35 5.21578 21.2689 5.01993 21.1245 4.87553C20.9801 4.73112 20.7842 4.65 20.58 4.65H3.42Z"/></svg>';

  // A puzzle piece, as Safari marks its Extensions menu.
  const EXTENSIONS_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z"/></svg>';

  const openedByTutorialCard = /[#&]ebfTutorial\b/.test(location.hash);
  const openedBySetup = /[#&]ebfSetup\b/.test(location.hash);

  const sendToBackground = (message) => api.runtime.sendMessage(message).catch(() => undefined);
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const affiliateCookieNames = () =>
    document.cookie
      .split("; ")
      .map((cookie) => cookie.split("=")[0])
      .filter((name) => config.affiliateCookie.test(name));
  const shoppingToken = () => document.cookie.match(/(?:^|;\s*)TOKEN=([^;]+)/)?.[1];

  sendToBackground({ type: "report-permissions", origin: location.origin, force: openedBySetup });
  if (location.hostname === config.sasShoppingHost) {
    // After a login the pill asked for: activate the Partner through its affiliate link, which leads
    // back to the page the user was on. Without a click the user goes back there all the same.
    let activating = false;
    const activateAfterLogin = async () => {
      if (activating || document.hidden) return;
      activating = true;
      const pending = await EBCampaigns.takePendingLogin();
      const click = pending && (await sendToBackground({ type: "create-click", shopId: pending.partnerId }));
      if (pending) location.replace(click?.link || pending.originalUrl);
      activating = false;
    };
    const sendShoppingToken = async () => {
      await sendToBackground({ type: "keep-shopping-token", token: shoppingToken() });
      if ((await sendToBackground({ type: "shopping-login" })) > Date.now()) activateAfterLogin();
    };
    sendShoppingToken();
    // A login or logout that does not reload the page.
    globalThis.cookieStore?.addEventListener("change", (event) => {
      if ([...event.changed, ...event.deleted].some((cookie) => cookie.name === "TOKEN")) sendShoppingToken();
    });
  }

  // What the popup and the Dev page ask this page.
  const googlePartnersOnPage = new Set();
  const answers = {
    "ebfinder-affiliate-cookies": affiliateCookieNames,
    "ebfinder-detected": () => ({ matches: [...googlePartnersOnPage] }),
  };
  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const answer = answers[message?.type];
    if (answer) sendResponse(answer());
  });

  // The Test and Verify pages on our website read these to show whether the extension has access.
  // The version first: it tells the page the extension runs, even while the background script starts.
  if (location.hostname === config.host) {
    document.documentElement.dataset.ebfinderVersion = api.runtime.getManifest().version;
    const grants = await sendToBackground({ type: "get-permissions" });
    document.documentElement.dataset.ebfinderAccess = grants && grants.hasAllUrls ? "all" : "partial";
    return;
  }

  // Two small storage reads. A page that is not a Partner, Google or SAS page stops after the host lookup below.
  const market = await EBCampaigns.getMarket();
  let index = await EBCampaigns.loadIndex(market);
  if (!index) {
    // Nothing is stored yet (first run, or after a reset): wait for the list once.
    await Promise.race([
      sendToBackground({ type: "refresh-campaigns", market }),
      delay(EBCampaigns.FETCH_TIMEOUT_MS + 1000),
    ]);
    index = await EBCampaigns.loadIndex(market);
  }
  if (!index) return;

  const earnText = (campaign) =>
    t("earn", {
      points: t("points", { count: EBCampaigns.pointsText(campaign) }),
      suffix: EBCampaigns.suffix(campaign, market),
    });

  const visitPartner = (host) => {
    location.href = `https://${host}`;
  };

  const getTutorial = async () => {
    await Promise.race([sendToBackground({ type: "sync-reset" }), delay(1000)]);
    const { tutorial = {} } = await api.storage.local.get(["tutorial"]).catch(() => ({}));
    return { ...tutorial, active: !(tutorial.finished || tutorial.dismissed) };
  };
  const stampTutorial = (step) => sendToBackground({ type: "stamp-tutorial", step });

  const createShadowSurface = (id) => {
    const root = document.createElement("div");
    root.id = id;
    const shadow = root.attachShadow({ mode: "open" });
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = STYLES_URL;
    const styled = new Promise((resolve) => {
      stylesheet.addEventListener("load", () => resolve(true), { once: true });
      stylesheet.addEventListener("error", () => resolve(false), { once: true });
      setTimeout(() => resolve(false), STYLESHEET_TIMEOUT_MS);
    });
    shadow.appendChild(stylesheet);
    document.documentElement.appendChild(root);
    return { root, shadow, styled };
  };

  const whenFound = (find, onFound, limitMs) => {
    const found = find();
    if (found) return onFound(found);
    const observer = new MutationObserver(() => {
      const el = find();
      if (!el) return;
      observer.disconnect();
      onFound(el);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
    setTimeout(() => observer.disconnect(), limitMs);
  };

  // Usercentrics keeps its element and empties its shadow tree; the others hide theirs.
  const consentBannerOpen = () =>
    [...document.querySelectorAll(config.consentBanners)].some((banner) =>
      banner.shadowRoot
        ? !!banner.shadowRoot.querySelector("[role=dialog]")
        : banner.checkVisibility({ visibilityProperty: true }),
    );

  // The button that accepts all cookies in an open banner, also inside a banner's shadow tree.
  const consentAcceptButton = () =>
    [document, ...[...document.querySelectorAll(config.consentBanners)].map((banner) => banner.shadowRoot)]
      .flatMap((tree) => [...(tree?.querySelectorAll(config.consentAccept) || [])])
      .find((button) => button.checkVisibility({ visibilityProperty: true }));

  // The site's own banner, reopened by consent.js. False when the site's consent tool is not one we know.
  const reopenConsentBanner = () =>
    !document.dispatchEvent(new CustomEvent("ebfinder-reopen-consent", { cancelable: true }));

  // Calls back, once per frame at most, whenever a consent banner may have opened or closed.
  const watchConsentBanners = (onChange) => {
    let frame;
    const check = () => {
      for (const banner of document.querySelectorAll(config.consentBanners)) {
        observer.observe(banner, { attributes: true });
        if (banner.shadowRoot) observer.observe(banner.shadowRoot, { childList: true, subtree: true });
      }
      onChange();
    };
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(check);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    check();
  };

  const viewportCenterAnchor = () => new DOMRect(innerWidth / 2, 72, 0, 0);

  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

  const spotlightPath = (rect) => {
    const x1 = rect.left - SPOTLIGHT_PADDING;
    const y1 = rect.top - SPOTLIGHT_PADDING;
    const x2 = rect.right + SPOTLIGHT_PADDING;
    const y2 = rect.bottom + SPOTLIGHT_PADDING;
    const r = Math.min(SPOTLIGHT_RADIUS, (x2 - x1) / 2, (y2 - y1) / 2);
    const arc = `A${r} ${r} 0 0 1`;
    return (
      `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z` +
      `M${x1 + r} ${y1}H${x2 - r}${arc} ${x2} ${y1 + r}V${y2 - r}${arc} ${x2 - r} ${y2}` +
      `H${x1 + r}${arc} ${x1} ${y2 - r}V${y1 + r}${arc} ${x1 + r} ${y1}Z")`
    );
  };

  const anchorCard = ({ card, arrow, overlay, ring, getRect }) => {
    const rect = getRect();
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const gap = COACH_ARROW_REACH + (rect.width ? SPOTLIGHT_PADDING : 0);
    const fitsBelow = rect.bottom + gap + height <= innerHeight - COACH_GUTTER;
    const fitsAbove = rect.top - gap - height > COACH_GUTTER;
    // A ringed button usually has the banner's other buttons under it, which the card must not cover.
    const above = ring ? fitsAbove : !fitsBelow && fitsAbove;
    const centerX = rect.left + rect.width / 2;
    const left = clamp(centerX - width / 2, COACH_GUTTER, innerWidth - width - COACH_GUTTER);
    card.dataset.placement = above ? "top" : "bottom";
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(above ? rect.top - gap - height : rect.bottom + gap)}px`;
    arrow.style.left = `${Math.round(clamp(centerX - left, COACH_ARROW_INSET, width - COACH_ARROW_INSET))}px`;
    if (overlay) overlay.style.clipPath = rect.width ? spotlightPath(rect) : "none";
    if (ring) {
      ring.style.left = `${Math.round(rect.left - SPOTLIGHT_PADDING)}px`;
      ring.style.top = `${Math.round(rect.top - SPOTLIGHT_PADDING)}px`;
      ring.style.width = `${Math.round(rect.width + 2 * SPOTLIGHT_PADDING)}px`;
      ring.style.height = `${Math.round(rect.height + 2 * SPOTLIGHT_PADDING)}px`;
    }
  };

  // With a ring, the card and a blue ring around its anchor go in the top layer, above a site's own dialogs.
  const showAnchoredCard = ({ rootId, getRect, html, dimPage, withRing }) => {
    if (document.getElementById(rootId)) return null;
    const { root, shadow } = createShadowSurface(rootId);
    const overlay = dimPage ? document.createElement("div") : null;
    if (overlay) {
      overlay.className = "coach-overlay";
      shadow.appendChild(overlay);
    }
    const card = document.createElement("div");
    card.className = dimPage ? "coach-card" : "coach-card coach-hint";
    card.innerHTML = `<span class="coach-arrow"></span>${html}`;
    shadow.appendChild(card);
    const ring = withRing ? document.createElement("div") : null;
    if (ring) {
      ring.className = "coach-ring";
      shadow.appendChild(ring);
      for (const layer of [ring, card]) {
        layer.popover = "manual";
        layer.showPopover();
      }
    }
    const parts = { card, overlay, ring, arrow: card.firstChild, getRect };

    let frame = 0;
    const reanchor = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => anchorCard(parts));
    };
    const cardResize = new ResizeObserver(reanchor);
    cardResize.observe(card);
    addEventListener("scroll", reanchor, true);
    addEventListener("resize", reanchor);

    const setVisible = (visible) => {
      card.classList.toggle("is-visible", visible);
      if (ring) ring.classList.toggle("is-visible", visible);
      if (overlay) overlay.classList.toggle("is-visible", visible);
    };
    requestAnimationFrame(() => {
      anchorCard(parts);
      requestAnimationFrame(() => setVisible(true));
    });

    const remove = async () => {
      root.removeAttribute("id");
      removeEventListener("scroll", reanchor, true);
      removeEventListener("resize", reanchor);
      cardResize.disconnect();
      cancelAnimationFrame(frame);
      setVisible(false);
      await delay(320);
      root.remove();
    };
    return { card, remove, reanchor };
  };

  let currentHint = null;
  const removeHint = () => {
    if (currentHint) currentHint.remove();
    currentHint = null;
  };
  const showHint = (getRect, text, withRing) => {
    removeHint();
    currentHint = showAnchoredCard({ rootId: HINT_ROOT_ID, getRect, html: `<p>${text}</p>`, withRing });
  };

  const showCoachmark = ({ getRect, step, title, body, caption, ctaLabel, onCta, onClose, onSkip, withIcon, canSkip = true }) => {
    const dots = Array.from({ length: TUTORIAL_STEP_COUNT }, (_, i) => {
      const state = i + 1 === step ? "is-active" : i + 1 < step ? "is-done" : "";
      return `<i class="${state}"></i>`;
    }).join("");
    const coachmark = showAnchoredCard({
      rootId: COACH_ROOT_ID,
      getRect,
      dimPage: true,
      html: `
        <button class="btn btn-icon btn-secondary coach-close" type="button" aria-label="${t("close")}">×</button>
        ${withIcon ? `<img class="eb-icon" src="${EB_ICON_URL}" alt="" width="56" height="56">` : ""}
        <p class="coach-title">${title}</p>
        <p>${body}</p>
        ${caption ? `<p class="coach-caption">${caption}</p>` : ""}
        <div class="coach-footer">
          <span class="coach-dots" aria-hidden="true">${dots}</span>
          ${canSkip ? `<button class="btn btn-ghost coach-skip" type="button">${t("coachSkip")}</button>` : ""}
          <button class="btn btn-primary coach-cta" type="button">${ctaLabel}</button>
        </div>`,
    });
    if (!coachmark) return false;
    const onTap = (selector, action) => {
      const button = coachmark.card.querySelector(selector);
      if (!button) return;
      button.addEventListener("click", async () => {
        if (action) await action();
        coachmark.remove();
      });
    };
    onTap(".coach-cta", onCta);
    onTap(".coach-close", onClose);
    onTap(".coach-skip", async () => {
      if (onSkip) onSkip();
      await stampTutorial("dismissed");
    });
    return true;
  };

  const showCoachmarkThenHint = ({ getRect, hintText, ...coachmark }) => {
    const hint = () => showHint(getRect, hintText);
    return showCoachmark({ getRect, ctaLabel: t("coachGotIt"), onCta: hint, onClose: hint, ...coachmark });
  };

  // This page's address with the landing's tracking parameters, when the click lands on this site.
  const landingOnThisPage = (landing) => {
    const url = URL.parse(landing || "");
    if (!url?.search || url.hostname.replace(/^www\./, "") !== location.hostname.replace(/^www\./, "")) return null;
    const here = new URL(location.href);
    for (const [name, value] of url.searchParams) here.searchParams.set(name, value);
    return here.href;
  };

  // Activates in place when the click lands on this site and through the affiliate link when it lands
  // elsewhere. Without a login it goes to SAS's login first; the SAS page then picks the activation up.
  // When the click is refused for another reason it goes through SAS Online Shopping.
  const activate = async (pill, campaign) => {
    if (pill.dataset.state === "working") return;
    removeHint();
    showPillState(pill, campaign, "working");
    const [click] = await Promise.all([
      sendToBackground({ type: "create-click", shopId: campaign.partnerId }),
      EBCampaigns.storePendingReturn(campaign.partnerId, location.href),
      stampTutorial("activateTapped"),
    ]);
    const loginNeeded = click?.status === 401;
    if (loginNeeded) await EBCampaigns.storePendingLogin(campaign.partnerId);
    location.href =
      landingOnThisPage(click?.landing) || click?.link || (loginNeeded ? config.loyaltyKeyLogin : campaign.url);
  };

  // On a Mac, once points are tracked the banner says so for a moment, then leaves the page for good.
  // It says so once per site for as long as the tab lives, like a dismissal (see pillDismissed).
  const enabledShown = () => {
    try {
      return sessionStorage.getItem("ebfinderEnabledShown") !== null;
    } catch {
      return false;
    }
  };
  const leaveSoon = (pill) => {
    if ("leaving" in pill.dataset) return;
    pill.dataset.leaving = "";
    try {
      sessionStorage.setItem("ebfinderEnabledShown", "");
    } catch {}
    setTimeout(() => {
      pill.classList.add("is-leaving");
      setTimeout(() => pill.getRootNode().host?.remove(), BAR_LEAVE_MS);
    }, BAR_ENABLED_MS);
  };

  // The pill's label says what the user has to do for points to be tracked. Once they are, it is
  // hidden; when that happens in front of the user, it confirms with a checkmark and fades out.
  // The Mac's banner is the same element in another layout (see showPill): there, tracked points
  // show as "EuroBonus is enabled" until leaveSoon takes the banner away.
  const showPillState = (pill, campaign, state) => {
    const labels = { activated: "pillActivated", cookiesNeeded: "pillCookiesNeeded", loginRequired: "pillLoginRequired", working: "pillWorking" };
    const label = t(labels[state] || "activate");
    const before = pill.dataset.state;
    const justActivated = state === "activated" && (before ? before !== "activated" : isAffiliateLanding());
    if (justActivated || state !== "activated") pill.classList.toggle("is-confirming", justActivated);
    // Also on a later visit: declined cookies may have been accepted since.
    if (state === "activated" && before !== "activated") finishTutorial();
    pill.dataset.state = state;
    pill.querySelector("span").textContent = label;
    const enabledOnMac = state === "activated" && ON_MAC;
    pill.setAttribute("aria-label", enabledOnMac ? t("bannerActivated") : `${label}: ${campaign.name}. ${earnText(campaign)}`);
    if (enabledOnMac) leaveSoon(pill);
    // The banner comes down once on its own, so the blue line it leaves behind is known as ours.
    // Not on a Mac, where the banner itself says it.
    else if (justActivated && pill.isConnected) peekBanner(pill.nextElementSibling);
  };

  const renderPillState = async (pill, campaign) => {
    const state = await EBCampaigns.readActivationState(campaign, affiliateCookieNames().length > 0);
    // An activation in progress keeps its spinner until the page reloads.
    if (pill.dataset.state !== "working") showPillState(pill, campaign, state);
  };

  // The state changes when an affiliate cookie comes or goes, when an activation is recorded,
  // and when the user comes back to the tab, perhaps after logging in on another.
  const watchPillState = (pill, campaign) => {
    const render = () => renderPillState(pill, campaign);
    globalThis.cookieStore?.addEventListener("change", (event) => {
      if ([...event.changed, ...event.deleted].some((cookie) => config.affiliateCookie.test(cookie.name))) render();
    });
    api.storage.onChanged.addListener((changes) => {
      if (changes.activations) render();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) render();
    });
    // Back to this page after an activation that left it: the spinner is over.
    addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      delete pill.dataset.state;
      render();
    });
  };

  // A dismissed pill stays away on this site for as long as the tab lives.
  // Safari refuses the storage when all cookies are blocked; the pill then only goes for this page.
  const pillDismissed = () => {
    try {
      return sessionStorage.getItem("ebfinderPillDismissed") !== null;
    } catch {
      return false;
    }
  };
  const dismissPill = async (root, pill, banner) => {
    try {
      sessionStorage.setItem("ebfinderPillDismissed", "");
    } catch {}
    removeHint();
    const { pillDismissTipShown } = await api.storage.local.get(["pillDismissTipShown"]).catch(() => ({ pillDismissTipShown: true }));
    if (pillDismissTipShown) return root.remove();
    // The first time, the banner says where the same actions are before everything leaves.
    api.storage.local.set({ pillDismissTipShown: true }).catch(() => {});
    pill.remove();
    banner.innerHTML = `<span class="eb-banner-panel">${EB_MARK}<span>${t("bannerExtensions")}</span>${EXTENSIONS_ICON}</span>`;
    banner.role = "status";
    banner.classList.add("is-note");
    peekBanner(banner).then(() => root.remove());
  };

  // The banner pulls down from the top edge, stays for a moment and goes back up.
  const peekBanner = (banner) =>
    new Promise((resolve) => {
      banner.classList.add("is-peeking");
      banner.addEventListener(
        "animationend",
        () => {
          banner.classList.remove("is-peeking");
          resolve();
        },
        { once: true },
      );
    });
  // While points are tracked, a blue line along the top edge stands in for the pill; a tap on it pulls the banner down.
  // Not on a Mac, where the banner itself says so and leaves; there it only carries the note after a dismissal.
  const newBanner = () => {
    const banner = document.createElement("button");
    banner.type = "button";
    banner.className = "eb-banner";
    banner.popover = "manual";
    banner.innerHTML = `<span class="eb-banner-panel">${EB_MARK}<span>${t("bannerActivated")}</span></span>`;
    const peek = () => banner.checkVisibility() && !banner.classList.contains("is-peeking") && peekBanner(banner);
    banner.addEventListener("click", peek);
    // Pulling down on a page that is at its top pulls the banner down with it.
    // Nothing under the finger may have scrolled either: a menu or a page that scrolls in a box of its own.
    const atTop = (el) => !el || (el.scrollTop <= 0 && atTop(el.parentElement));
    let pullFrom = null;
    addEventListener(
      "touchstart",
      (e) => (pullFrom = e.touches.length === 1 && scrollY <= 0 && atTop(e.target) ? e.touches[0].clientY : null),
      { passive: true },
    );
    addEventListener(
      "touchmove",
      (e) => {
        if (pullFrom === null || e.touches[0].clientY - pullFrom <= 60) return;
        pullFrom = null;
        peek();
      },
      { passive: true },
    );
    return banner;
  };

  const showPill = async (campaign) => {
    if (pillDismissed() || document.getElementById(PILL_ROOT_ID)) return null;
    const { root, shadow, styled } = createShadowSurface(PILL_ROOT_ID);
    if (!(await styled) || !root.isConnected) {
      root.remove();
      return null;
    }

    const banner = newBanner();
    const pill = document.createElement("a");
    pill.className = "eb-pill";
    pill.popover = "manual";
    pill.href = campaign.url;
    pill.innerHTML = `${EB_MARK}<span>${t("activate")}</span><button type="button" aria-label="${t("close")}">×</button>`;
    // On a Mac the pill is a banner along the top edge, with room to say which partner this is and what it
    // gives. The label (the first span, which showPillState writes) stays the button to press.
    if (ON_MAC) {
      pill.classList.add("is-bar");
      const about = Object.assign(document.createElement("span"), { className: "eb-bar-about" });
      about.append(
        Object.assign(document.createElement("strong"), { textContent: t("bannerTitle", { name: campaign.name }) }),
        ` ${earnText(campaign)}`,
      );
      const enabled = Object.assign(document.createElement("span"), {
        className: "eb-bar-enabled",
        textContent: t("bannerActivated"),
      });
      pill.querySelector("button").before(about, enabled);
    }
    pill.addEventListener("click", (e) => {
      e.preventDefault();
      if (e.target.closest("button")) return dismissPill(root, pill, banner);
      // Only the Mac's banner is still there while points are tracked: nothing to press.
      if (pill.dataset.state === "activated") return;
      // Cookies were declined after an activation: the site's banner comes back, where we know how.
      if (pill.dataset.state === "cookiesNeeded" && reopenConsentBanner()) return;
      activate(pill, campaign);
    });
    // Not awaited: the pill shows at once and its state follows. The Mac's banner says more, so it waits
    // for the state, and stays away when it would only repeat that points are tracked.
    // (Read before rendering, which marks it shown.)
    const shownBefore = ON_MAC && enabledShown();
    const rendered = renderPillState(pill, campaign);
    if (ON_MAC) {
      await rendered;
      if (pill.dataset.state === "activated" && !pill.classList.contains("is-confirming") && shownBefore) {
        root.remove();
        return null;
      }
    }
    watchPillState(pill, campaign);

    const smallViewport = document.createElement("div");
    smallViewport.className = "small-viewport-probe";
    shadow.append(pill, banner, smallViewport);
    pill.showPopover();
    banner.showPopover();
    // A Mac's window has no Safari bars that come and go.
    if (ON_MAC) return pill;

    let heightWithBarsShown = Infinity;
    const hideWithSafariBars = () => {
      pill.classList.toggle("is-minimized", innerHeight > heightWithBarsShown + SAFARI_BARS_MINIMIZED_GROWTH);
    };
    const measureSmallViewport = () => {
      heightWithBarsShown = smallViewport.offsetHeight;
      hideWithSafariBars();
    };
    measureSmallViewport();
    addEventListener("scroll", hideWithSafariBars, { passive: true });
    addEventListener("resize", measureSmallViewport, { passive: true });
    return pill;
  };

  const coachPill = async (pill) => {
    const unpin = () => pill.classList.remove("is-pinned");
    pill.classList.add("is-pinned");
    await delay(PILL_RISE_MS);
    // Points at the label, the part that looks like a button, on the Mac's wide banner.
    const target = ON_MAC ? pill.querySelector("span") : pill;
    const coached = showCoachmarkThenHint({
      onSkip: unpin,
      getRect: () => target.getBoundingClientRect(),
      hintText: t(ON_MAC ? "hintActivateMac" : "hintActivate"),
      step: 2,
      title: t(ON_MAC ? "coachBannerTitle" : "coachPillTitle"),
      body: t(ON_MAC ? "coachBannerBody" : "coachPillBody"),
    });
    if (!coached) unpin();
  };

  const BADGE_STYLE =
    "display:inline-block;width:18px;height:18px;overflow:visible;vertical-align:middle;background:transparent;" +
    "margin:0 0 0 6px;padding:0;border:0;line-height:0;cursor:pointer;user-select:none;position:relative;z-index:2147483646;opacity:1";
  const BADGE_ICON_STYLE =
    "position:absolute;top:50%;left:50%;translate:-50% -50%;display:block;width:20px;height:20px;max-width:none;border-radius:4px";
  // On a product card the badge is a tab in the bottom corner of the card's ring, clear of a shop's own
  // labels at the top, and says the points the purchase gives. The price rank is a tab in the top corner.
  // EB blue, softer on a dark page. The page's own background decides, since a site's theme need not follow the system's.
  const pageIsDark = () => {
    const [r, g, b, alpha = 1] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number);
    return alpha ? r + g + b < 384 : matchMedia("(prefers-color-scheme: dark)").matches;
  };
  const EB_BLUE = pageIsDark() ? "#4c7dea" : "#003df5";
  const CARD_MARK_STYLE =
    "position:absolute;right:0;display:flex;align-items:center;gap:4px;height:26px;margin:0;border:0;color:#fff;" +
    `background:${EB_BLUE};` +
    "font:600 12px/26px system-ui;white-space:nowrap;user-select:none;z-index:2147483647;opacity:1";
  const CHIP_STYLE = CARD_MARK_STYLE + ";bottom:0;padding:0 9px 0 6px;cursor:pointer";
  const CHIP_ICON_STYLE = "display:block;width:20px;height:20px;fill:#fff";
  // The card's own outline turns blue, and the ring thickens it to 3px from the inside.
  const RING_STYLE = `position:absolute;inset:0;margin:0;padding:0;border:0 solid ${EB_BLUE};background:none;pointer-events:none;z-index:2147483646;opacity:1`;
  // The rank lies under the ring, so the frame runs unbroken around the card.
  const RANK_STYLE = CARD_MARK_STYLE + ";top:0;padding:0 8px;pointer-events:none;z-index:2147483645";
  const CHEAPEST_STYLE = RANK_STYLE + ";background:#f59e0b;color:#1f1300";
  // The sort menu sits by Google's own "⋮" button: EB blue, lighter where the page is dark.
  const SORT_CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23${EB_BLUE.slice(1)}' stroke-width='1.5'/%3E%3C/svg%3E")`;
  const SORT_MENU_STYLE =
    "position:relative;display:block;flex:none;align-self:center;width:auto;height:28px;padding:0 26px 0 12px;box-sizing:border-box;" +
    `border:1px solid ${EB_BLUE};border-radius:14px;background:${SORT_CHEVRON} no-repeat right 10px center / 10px 6px;color:${EB_BLUE};` +
    "font:500 13px/26px system-ui;white-space:nowrap;cursor:pointer;opacity:1";
  // The menu itself lies unseen over the "Sort" label, so the label stays put and the system's menu marks the chosen order.
  const SORT_SELECT_STYLE = "position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;appearance:none;-webkit-appearance:none;cursor:pointer;opacity:0";
  // On a site's logo the badge is a blue ring with a white gap inside it, and a round "EB" mark on its bottom-right corner.
  const LOGO_RING_STYLE =
    `position:absolute;inset:0;margin:0;padding:0;border:2px solid ${EB_BLUE};border-radius:50%;box-sizing:border-box;background:none;` +
    "box-shadow:inset 0 0 0 1.5px #fff;pointer-events:none;z-index:1;opacity:1";
  const LOGO_BADGE_STYLE =
    "position:absolute;right:-7px;bottom:-1px;width:16px;height:16px;margin:0;padding:0;border:0;border-radius:50%;box-sizing:border-box;" +
    `background:${EB_BLUE};` +
    "color:#fff;font:700 8px/16px system-ui;text-align:center;white-space:nowrap;cursor:pointer;user-select:none;z-index:2;opacity:1";
  const RANK_CLASS = "ebfinder-rank";
  const CARD_MIN_HEIGHT = 120;
  const important = (style) => style.replaceAll(";", " !important;") + " !important";

  // The card's outer border: the outermost element around it that is about the card's size,
  // which leaves out the row the cards sit in.
  const cardFrame = (card) => {
    const fits = (el) => el !== document.body && el.offsetWidth < card.offsetWidth * 1.2 && el.offsetHeight < card.offsetHeight * 1.5;
    let frame = card;
    while (frame.parentElement && fits(frame.parentElement)) frame = frame.parentElement;
    if (getComputedStyle(frame).position === "static") frame.style.setProperty("position", "relative", "important");
    // What is added to the frame goes over all of the card, and over nothing outside it.
    frame.style.setProperty("isolation", "isolate", "important");
    return frame;
  };
  const frameRadius = (frame) => {
    const radius = getComputedStyle(frame).borderTopLeftRadius;
    return parseFloat(radius) ? radius : "12px";
  };
  const addToFrame = (frame, element, style) => {
    element.style.cssText = important(style);
    frame.append(element);
  };

  // A line that starts with an amount: "1 299,00 kr", "kr 1.299,00", "79,95 €". The first is the card's price;
  // one after a "+" is shipping. "99 kr/mån" and an amount inside a title are no price.
  const GAP = "[ \\u00a0\\u202f]?";
  const AMOUNT = "(\\d[\\d \\u00a0\\u202f.]*(?:,\\d\\d)?)";
  const CURRENCY = "(?:kr|€)(?![\\w/])";
  const PRICE = new RegExp(`^(\\+${GAP})?(?:${AMOUNT}${GAP}${CURRENCY}|${CURRENCY}${GAP}${AMOUNT})`, "gm");
  const cardPrice = (card) => {
    const amounts = [...card.innerText.matchAll(PRICE)].map(([, plus, before, after]) => ({
      shipping: !!plus,
      amount: parseFloat((before || after).replace(/[^\d,]/g, "").replace(",", ".")),
    }));
    const price = amounts.find((a) => !a.shipping)?.amount;
    return price && { price, total: price + (amounts.find((a) => a.shipping)?.amount || 0) };
  };

  // What the purchase gives: a set number for a new customer, a share of the price, or the rate when no price is known.
  const purchasePointsText = (campaign, price) => {
    const text = (points) => t("pointsShort", { count: points.toLocaleString("sv-SE") });
    const rate = EBCampaigns.points(campaign);
    if (campaign.kind === "fixed") return text(rate);
    return price ? text(Math.round((price * rate) / 100)) : `${text(rate)} ${EBCampaigns.suffix(campaign, market, true)}`;
  };

  // Every product card with a price says its place by price, shipping included; the cheapest has a star.
  // Equal prices share a place. The sort menu puts the cards in another order, within the row Google laid them out in.
  const googleCards = new Map();
  let sortOrder = "google";
  const sortedCards = (byPrice) => (sortOrder === "partners" ? byPrice.toSorted((a, b) => b.partner - a.partner) : byPrice);
  const rankGoogleCards = () => {
    for (const card of googleCards.keys()) if (!card.isConnected) googleCards.delete(card);
    const frames = new Set();
    const priced = [...googleCards.values()].filter((c) => c.total && !frames.has(c.frame) && frames.add(c.frame));
    const byPrice = priced.length > 1 ? priced.sort((a, b) => a.total - b.total) : [];
    for (const rank of document.querySelectorAll(`.${RANK_CLASS}`)) {
      if (!byPrice.some((c) => c.frame === rank.parentElement)) rank.remove();
    }
    const sorted = sortedCards(byPrice);
    for (const card of byPrice) {
      const { frame, total } = card;
      // Below zero, so what has no price ("Show more from…") comes after the cards.
      frame.style.setProperty("order", sortOrder === "google" ? "" : sorted.indexOf(card) - sorted.length, "important");
      const place = byPrice.findIndex((c) => c.total === total) + 1;
      const text = place === 1 ? "★ 1" : String(place);
      let rank = frame.querySelector(`.${RANK_CLASS}`);
      if (rank?.textContent === text) continue;
      if (!rank) {
        rank = document.createElement("span");
        rank.className = RANK_CLASS;
        rank.ariaHidden = "true";
        frame.append(rank);
      }
      rank.textContent = text;
      rank.style.cssText = important(`${place === 1 ? CHEAPEST_STYLE : RANK_STYLE};border-radius:0 ${frameRadius(frame)}`);
    }
    showSortMenu(byPrice);
  };

  // The part of the page the row of cards scrolls in.
  const rowHost = (row) => {
    let host = row;
    while (host.parentElement && host.offsetWidth > document.documentElement.clientWidth) host = host.parentElement;
    return host.closest("g-scrolling-carousel") || host;
  };
  // Google's own "⋮" button for the cards: the last small button just above them, in the nearest part of the page that has one.
  const contextButton = (host) => {
    for (let el = host.parentElement, i = 0; el && el !== document.body && i < 20; el = el.parentElement, i++) {
      const buttons = [...el.querySelectorAll("[role=button]")].filter(
        (b) =>
          b.offsetWidth &&
          b.offsetWidth <= 56 &&
          !host.contains(b) &&
          b.compareDocumentPosition(host) & Node.DOCUMENT_POSITION_FOLLOWING &&
          host.getBoundingClientRect().top - b.getBoundingClientRect().bottom >= 0 &&
          host.getBoundingClientRect().top - b.getBoundingClientRect().bottom < 96,
      );
      if (buttons.length) return buttons.at(-1);
    }
  };
  // The section's heading above the cards ("Sponsored results"), when it has a line of its own.
  const sectionHeading = (host) =>
    [...document.querySelectorAll("[role=heading]")].findLast((heading) => {
      const gap = host.getBoundingClientRect().top - heading.getBoundingClientRect().bottom;
      return heading.offsetWidth && gap >= 0 && gap < 140 && getComputedStyle(heading.parentElement).display === "block";
    });
  // On a phone, at the end of the section heading's line. Otherwise beside the "⋮" button in the line it sits in: before it
  // where it ends the line above the cards, after it otherwise. Above the cards without either.
  const placeSortMenu = (menu, host) => {
    const heading = innerWidth < 600 && sectionHeading(host);
    if (heading) {
      heading.parentElement.style.setProperty("display", "flex", "important");
      heading.parentElement.style.setProperty("align-items", "center", "important");
      menu.style.setProperty("margin", "0 0 0 auto", "important");
      return heading.after(menu);
    }
    let slot = contextButton(host);
    while (slot && !getComputedStyle(slot.parentElement).display.includes("flex")) slot = slot.parentElement === document.body ? null : slot.parentElement;
    // A line taller than a header is the page's own layout, not the line the button sits in.
    if (!slot || slot.parentElement.offsetHeight > 72) {
      menu.style.setProperty("margin", "0 16px 10px auto", "important");
      return host.before(menu);
    }
    const atEnd = host.getBoundingClientRect().right - slot.getBoundingClientRect().right < 48;
    menu.style.setProperty("margin", atEnd ? "0 8px 0 auto" : "0 0 0 10px", "important");
    slot[atEnd ? "before" : "after"](menu);
  };
  // Cards slide from where they were to where the new order puts them, from no further than a screen away.
  const slideCards = (reorder) => {
    const frames = [...googleCards.values()].map((c) => c.frame);
    const before = frames.map((frame) => frame.getBoundingClientRect().left);
    reorder();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    frames.forEach((frame, i) => {
      const moved = Math.max(-innerWidth, Math.min(innerWidth, before[i] - frame.getBoundingClientRect().left));
      if (moved) frame.animate([{ translate: `${moved}px 0` }, { translate: "0 0" }], { duration: 400, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    });
  };
  let sortMenu;
  const newSortMenu = () => {
    const menu = document.createElement("label");
    const select = document.createElement("select");
    menu.style.cssText = important(SORT_MENU_STYLE);
    select.style.cssText = important(SORT_SELECT_STYLE);
    select.ariaLabel = t("sortButton");
    for (const order of ["google", "price", "partners"]) select.add(new Option(t(`sort_${order}`), order));
    menu.append(t("sortButton"), select);
    select.addEventListener("change", () =>
      slideCards(() => {
        sortOrder = select.value;
        rankGoogleCards();
        // Back to the start of the row, where the first card now is.
        const row = document.querySelector(`.${RANK_CLASS}`).parentElement.parentElement;
        for (let el = row; el && el !== rowHost(row).parentElement; el = el.parentElement) el.scrollLeft = 0;
      }),
    );
    return menu;
  };
  const showSortMenu = (byPrice) => {
    // The first row of ranked cards on the page; sorting needs it to lay its cards out in a line.
    const row = document.querySelector(`.${RANK_CLASS}`)?.parentElement.parentElement;
    if (!byPrice.length || getComputedStyle(row).display !== "flex") {
      sortOrder = "google";
      for (const { frame } of googleCards.values()) frame.style.removeProperty("order");
      return sortMenu?.remove();
    }
    sortMenu ||= newSortMenu();
    sortMenu.lastChild.value = sortOrder;
    if (!sortMenu.isConnected) placeSortMenu(sortMenu, rowHost(row));
  };

  // The site's logo in a search result: the first small square picture near the element, with the round frame Google draws around it.
  const isLogo = (box) => box.offsetWidth >= 16 && box.offsetWidth <= 40 && box.offsetWidth === box.offsetHeight;
  const resultLogo = (el) => {
    for (let i = 0; i < 8 && el; i++, el = el.parentElement) {
      let logo = [...el.querySelectorAll("img")].find(isLogo)?.parentElement;
      while (logo && isLogo(logo.parentElement)) logo = logo.parentElement;
      if (logo) return logo;
    }
  };

  // The site a logo belongs to: the first line beside it that starts with an address, like "https://www.shop.se › path".
  const SITE_LINE = /^(?:https?:\/\/)?((?:[\w-]+\.)+[a-z]{2,})(?=$|[\s›/])/i;
  const logoHost = (logo) => {
    const logos = (el) => [...el.querySelectorAll("img")].filter(isLogo).length;
    for (let el = logo.parentElement; el && el.offsetHeight <= 130 && logos(el) === 1; el = el.parentElement) {
      const lines = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let line = lines.nextNode(); line; line = lines.nextNode()) {
        const host = line.data.trim().match(SITE_LINE)?.[1];
        if (host) return host;
      }
    }
  };

  const addBadge = (target, campaign, card) => {
    const isBadge = (el) => el && el.classList.contains(BADGE_CLASS);
    if (!target.parentNode || isBadge(target) || isBadge(target.nextElementSibling)) return;
    const logo = !card && resultLogo(target);
    if (logo && logo.querySelector(`.${BADGE_CLASS}`)) return;
    const badge = document.createElement("span");
    badge.className = BADGE_CLASS;
    badge.title = t("badgeTitle", {
      name: campaign.name,
      points: t("points", { count: EBCampaigns.pointsText(campaign) }),
      suffix: EBCampaigns.suffix(campaign, market),
    });
    badge.role = "link";
    badge.ariaLabel = card ? badge.title : t("badgeAria");
    badge.tabIndex = 0;
    if (card) {
      // The bare EB mark: the tab is its tile.
      badge.innerHTML = EB_MARK;
      badge.firstElementChild.style.cssText = important(CHIP_ICON_STYLE);
      badge.append(purchasePointsText(campaign, card.price));
    } else {
      badge.innerHTML = logo ? "EB" : `<img src="${EB_ICON_URL}" alt="" draggable="false" style="${important(BADGE_ICON_STYLE)}">`;
    }

    const keepFromGoogle = (e) => e.stopImmediatePropagation();
    const openPartner = async (e) => {
      e.preventDefault();
      keepFromGoogle(e);
      removeHint();
      await stampTutorial("badgeTapped");
      visitPartner(campaign.domains[0].domain + (campaign.domains[0].path || ""));
    };
    badge.addEventListener("click", openPartner);
    badge.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && openPartner(e));
    for (const type of ["mousedown", "pointerdown", "touchstart"]) {
      badge.addEventListener(type, keepFromGoogle, { passive: true });
    }
    if (logo) {
      if (getComputedStyle(logo).position === "static") logo.style.setProperty("position", "relative", "important");
      logo.style.setProperty("border-color", "transparent", "important");
      addToFrame(logo, document.createElement("span"), LOGO_RING_STYLE);
      addToFrame(logo, badge, LOGO_BADGE_STYLE);
      return;
    }
    if (!card) {
      badge.style.cssText = important(BADGE_STYLE);
      target.after(badge);
      return;
    }
    const radius = frameRadius(card.frame);
    const outline = parseFloat(getComputedStyle(card.frame).borderTopWidth);
    card.frame.style.setProperty("border-color", EB_BLUE, "important");
    addToFrame(card.frame, document.createElement("span"), `${RING_STYLE};border-width:${Math.max(3 - outline, 0)}px;border-radius:calc(${radius} - ${outline}px)`);
    addToFrame(card.frame, badge, `${CHIP_STYLE};border-radius:${radius} 0`);
  };

  // Google shows a vendor as a host ('outnorth.se') or as a name ('Outnorth').
  const positionForVendor = (index, vendor) => {
    const position = vendor.includes(".") ? matchUrl(index, `https://${vendor.trim()}/`) : -1;
    return position >= 0 ? position : matchName(index, vendor);
  };

  const badgeGooglePartners = ({ index, campaigns }) => {
    const undecorated = (selector) => {
      const elements = document.querySelectorAll(`:is(${selector}):not([${DECORATED_ATTR}])`);
      for (const el of elements) el.setAttribute(DECORATED_ATTR, "");
      return elements;
    };
    const badge = (target, position, card) => {
      const campaign = campaigns[position];
      if (!campaign || !campaign.domains.length || card?.frame.querySelector(`.${BADGE_CLASS}`)) return false;
      googlePartnersOnPage.add(campaign.partnerId);
      addBadge(target, campaign, card);
      if (card) card.partner = true;
      return true;
    };
    for (const el of undecorated("[data-dtld]")) {
      const label = el.querySelector(GOOGLE_VENDOR_LABEL);
      const card = el.offsetHeight >= CARD_MIN_HEIGHT ? { frame: cardFrame(el), ...cardPrice(el), partner: false } : null;
      if (card) googleCards.set(el, card);
      const badged = badge(label || el, positionForVendor(index, el.dataset.dtld), card);
      // A host that is no partner leaves the label to the pass below, which tries the shop's name.
      if (badged) label?.setAttribute(DECORATED_ATTR, "");
    }
    for (const el of undecorated(GOOGLE_VENDOR_LABEL)) {
      badge(el, positionForVendor(index, el.ariaLabel.replace(/^\S+\s+/, "")), googleCards.get(el.closest("[data-dtld]")));
    }
    // Every other result that shows a site's logo: the address beside the logo says whose it is.
    for (const img of document.querySelectorAll(`img:not([${DECORATED_ATTR}])`)) {
      if (!isLogo(img) || img.closest("[data-dtld]")) continue;
      img.setAttribute(DECORATED_ATTR, "");
      const host = logoHost(img);
      if (host) badge(img, matchUrl(index, `https://${host}/`));
    }
    rankGoogleCards();
  };

  const coachGoogleSearch = async () => {
    const tutorial = await getTutorial();
    if (!tutorial.active || tutorial.badgeTapped) return;
    const BADGE_WAIT_MS = 4000;
    let badgeFound = false;
    whenFound(
      () => document.querySelector(`.${BADGE_CLASS}`),
      (badge) => {
        badgeFound = true;
        showCoachmarkThenHint({
          getRect: () => badge.getBoundingClientRect(),
          hintText: t("hintBadge"),
          step: 1,
          title: t("coachSearchTitle"),
          body: t("coachSearchBody"),
          withIcon: true,
        });
        badge.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
      },
      BADGE_WAIT_MS,
    );
    if (!openedByTutorialCard) return;
    await delay(BADGE_WAIT_MS);
    const knownHost = ["webhallen.com", `komplett.${market}`, `proshop.${market}`, Object.keys(index.hosts)[0]].find(
      (host) => host in index.hosts,
    );
    if (badgeFound || !knownHost) return;
    showCoachmark({
      getRect: viewportCenterAnchor,
      step: 1,
      title: t("coachEmptyTitle"),
      body: t("coachEmptyBody"),
      ctaLabel: `${t("coachSearchCta")} →`,
      withIcon: true,
      onCta: () => visitPartner(knownHost),
    });
  };

  const coachSasPartnerPage = async () => {
    // The last path segment of a Partner's page at SAS is the Partner id.
    const partnerId = location.pathname.split("/").filter(Boolean).pop();
    if (!partnerId || !(await EBCampaigns.getPendingReturn(partnerId))) return;
    const tutorial = await getTutorial();
    if (!tutorial.active || tutorial.returned) return;

    const SHOP_BUTTON_WAIT_MS = 10000;
    const CONSENT_WAIT_MS = 60000;
    const loggedIn = !!shoppingToken();
    const consentOpen = () => !!document.getElementById(SAS_CONSENT_DIALOG_ID);
    const step = { step: 3, title: t("coachSasTitle"), body: t("coachSasBody"), caption: t("coachCookieCaption") };

    whenFound(
      () => !consentOpen() && document.querySelector(SAS_SHOP_BUTTON),
      (button) => {
        const getRect = () => (document.querySelector(SAS_SHOP_BUTTON) || button).getBoundingClientRect();
        if (loggedIn) showHint(getRect, t("hintShop"));
        else showCoachmarkThenHint({ getRect, hintText: t("hintShopLogin"), ...step });
      },
      CONSENT_WAIT_MS,
    );
    await delay(SHOP_BUTTON_WAIT_MS);
    if (consentOpen() || document.getElementById(HINT_ROOT_ID)) return;
    showCoachmark({ getRect: viewportCenterAnchor, ctaLabel: t("coachGotIt"), withIcon: true, ...step });
  };

  const isAffiliateLanding = () => {
    const params = new URL(location.href).searchParams;
    const campaign = (params.get("utm_campaign") || "").toLowerCase();
    return (
      AFFILIATE_PARAMS.some((name) => params.has(name)) ||
      AFFILIATE_SOURCES.test((params.get("utm_source") || "").toLowerCase()) ||
      (campaign.includes("sas") && campaign.includes("onlineshopping"))
    );
  };

  const pageOf = (href) => {
    const url = new URL(href);
    return (url.hostname + url.pathname).toLowerCase().replace(/^www\./, "").replace(/\/$/, "");
  };

  const returnToOriginalPage = async (partnerId) => {
    const pending = await EBCampaigns.getPendingReturn(partnerId);
    if (!pending || !isAffiliateLanding()) return false;
    await EBCampaigns.recordActivation(partnerId);
    await EBCampaigns.clearPendingReturn(partnerId);
    await stampTutorial("returned");
    if (pageOf(location.href) === pageOf(pending.originalUrl)) return false;
    const original = new URL(pending.originalUrl);
    for (const [name, value] of new URL(location.href).searchParams) original.searchParams.set(name, value);
    location.replace(original);
    return true;
  };

  // The tour ends when points are really being tracked, not when the user is merely back on the site.
  const finishTutorial = async () => {
    const tutorial = await getTutorial();
    if (tutorial.active && tutorial.returned) showDoneDialog();
  };

  // SAS's login page, reached from a "Log in" pill.
  const coachSasLogin = async () => {
    if (!(await EBCampaigns.hasPendingLogin()) || !(await getTutorial()).active) return;
    // Once per tab: a login can span several pages.
    if (sessionStorage.getItem("ebfinderLoginCoached") !== null) return;
    sessionStorage.setItem("ebfinderLoginCoached", "");
    showCoachmark({
      getRect: viewportCenterAnchor,
      step: 3,
      title: t("coachLoginTitle"),
      body: t("coachLoginBody"),
      ctaLabel: t("coachGotIt"),
      withIcon: true,
    });
  };

  const showDoneDialog = () => {
    const finish = () => stampTutorial("finished");
    showCoachmark({
      getRect: viewportCenterAnchor,
      step: 4,
      title: t("coachDoneTitle"),
      body: t("coachDoneBody"),
      ctaLabel: `✓ ${t("coachDoneCta")}`,
      withIcon: true,
      canSkip: false,
      onCta: finish,
      onClose: finish,
    });
  };

  // The pill waits until the tab is in view and the page has loaded. A page
  // with a stuck request never fires `load`, so the wait for it has a limit.
  const PAGE_LOAD_WAIT_MS = 3000;
  const pageLoadedAndVisible = async () => {
    if (document.hidden) {
      await new Promise((resolve) => document.addEventListener("visibilitychange", resolve, { once: true }));
    }
    if (document.readyState === "complete") return;
    await Promise.race([
      new Promise((resolve) => window.addEventListener("load", resolve, { once: true })),
      delay(PAGE_LOAD_WAIT_MS),
    ]);
  };

  if (location.hostname.includes("google.")) {
    const stored = await EBCampaigns.load(market);
    if (!stored) return;
    badgeGooglePartners(stored);
    let debounce;
    new MutationObserver(() => {
      clearTimeout(debounce);
      debounce = setTimeout(() => badgeGooglePartners(stored), 200);
    }).observe(document.body, { childList: true, subtree: true });
    if (location.pathname.startsWith("/search")) coachGoogleSearch();
    return;
  }

  if (location.hostname === config.sasShoppingHost) return coachSasPartnerPage();
  if (location.hostname === config.sasLoginHost) return coachSasLogin();

  if (matchUrl(index, location.href) < 0) return;

  const stored = await EBCampaigns.load(market);
  const campaign = stored && stored.campaigns[matchUrl(stored.index, location.href)];
  if (!campaign || (await returnToOriginalPage(campaign.partnerId))) return;
  // Back on a Partner's site without having logged in: the login is no longer pending.
  EBCampaigns.clearPendingLogin();

  await pageLoadedAndVisible();
  const tutorial = await getTutorial();
  const pill = await showPill(campaign);
  if (!pill) return;
  // The pill waits for the cookie banner to be answered: what it should say depends on the answer.
  // Meanwhile a hint on the banner's accept button says that points need cookies.
  let coach = tutorial.active && !tutorial.activateTapped;
  let hinted = null;
  const showWhenConsentAnswered = () => {
    if (!pill.isConnected) return;
    pill.hidden = consentBannerOpen();
    const accept = (pill.hidden && consentAcceptButton()) || null;
    if (accept !== hinted) {
      hinted = accept;
      if (accept) showHint(() => accept.getBoundingClientRect(), t("hintAcceptCookies"), true);
      else removeHint();
    }
    // A banner that slides in moves its button.
    if (accept) currentHint?.reanchor();
    if (pill.hidden || !coach) return;
    coach = false;
    coachPill(pill);
  };
  watchConsentBanners(showWhenConsentAnswered);
})();
