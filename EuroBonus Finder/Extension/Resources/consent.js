// Runs in the page's own world, where the consent tools keep their functions.
// Reopens the site's cookie banner when the EB pill asks, and says so by cancelling the event.
document.addEventListener("ebfinder-reopen-consent", (event) => {
  const reopen =
    (window.cookiehub && (() => window.cookiehub.openDialog())) ||
    (window.UC_UI && (() => window.UC_UI.showFirstLayer())) ||
    (window.OneTrust && (() => window.OneTrust.ToggleInfoDisplay())) ||
    // Cookiebot and Cookie Information share this name.
    (window.CookieConsent?.renew && (() => window.CookieConsent.renew()));
  if (!reopen) return;
  event.preventDefault();
  reopen();
});
