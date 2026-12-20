// Runs in the page's own world, where the consent tools keep their functions.
// Reopens the site's cookie banner when the EB pill asks, and says so by cancelling the event.
document.addEventListener("ebfinder-reopen-consent", (event) => {
  const tools = [
    [window.cookiehub, "openDialog"],
    [window.UC_UI, "showFirstLayer"],
    [window.OneTrust, "ToggleInfoDisplay"],
    // Cookiebot and Cookie Information share this name.
    [window.CookieConsent, "renew"],
  ];
  const [tool, reopen] = tools.find(([tool, reopen]) => typeof tool?.[reopen] === "function") || [];
  if (!tool) return;
  tool[reopen]();
  event.preventDefault();
});
