import { defineConfig } from 'void/config';
import { appStoreScript } from './src/appStore';
import { themeScript } from './src/theme';

export default defineConfig({
  database: { casing: 'snake_case' },
  routing: {
    typedRoutes: true,
    trailingSlash: true,
    // English URLs have no Locale prefix. One entry per page.
    rewrites: {
      '/': '/en/',
      '/about/': '/en/about/',
      '/downloads/': '/en/downloads/',
      '/partners/': '/en/partners/',
      '/platforms/': '/en/platforms/',
      '/privacy/': '/en/privacy/',
      '/support/': '/en/support/',
      '/terms/': '/en/terms/',
      '/verify/': '/en/verify/',
    },
    // The Disclaimer is now part of the Terms. The app's About screen linked to it.
    redirects: {
      '/disclaimer/': { to: '/terms/', status: 301 },
      '/*/disclaimer/': { to: '/:splat/terms/', status: 301 },
      // The Verify page replaced the Test page. Installed versions of the app still open the old
      // URL from Setup, with `#ebfSetup`: the browser keeps the fragment across the redirect.
      // They don't tag their links, so the redirect does. See `Website.swift` in the app.
      '/test-extension/': {
        to: '/verify/?utm_source=ebfinder-app&utm_medium=app&utm_campaign=test-extension',
        status: 301,
      },
      '/*/test-extension/': {
        to: '/:splat/verify/?utm_source=ebfinder-app&utm_medium=app&utm_campaign=test-extension',
        status: 301,
      },
    },
  },
  head: {
    title: 'EuroBonus Finder',
    titleTemplate: '%s | EuroBonus Finder',
    meta: [
      { charset: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'EuroBonus Finder' },
      { property: 'og:image', content: '/icon-256.png' },
      { name: 'twitter:card', content: 'summary' },
    ],
    link: [
      { rel: 'icon', href: '/icon-64.png', type: 'image/png' },
      { rel: 'apple-touch-icon', href: '/icon-256.png' },
    ],
    // OpenPanel: page views and referrers, no cookies. Only on the public site.
    script: [
      // Before the page paints: whether the App Store button can work here. See src/appStore.ts.
      { innerHTML: appStoreScript },
      // The theme the visitor picked in the footer. See src/theme.ts.
      { innerHTML: themeScript },
      {
        innerHTML: `if (location.hostname === 'eurobonus.pompa.se') {
  window.op = window.op || function () { (window.op.q = window.op.q || []).push(arguments); };
  window.op('init', { clientId: 'd70ed8e7-942f-45b7-8a03-c1ff8219e212', trackScreenViews: true });
  document.head.appendChild(Object.assign(document.createElement('script'), { src: 'https://openpanel.dev/op1.js', defer: true }));
}`,
      },
    ],
  },
  worker: {
    compatibility_date: '2026-03-24',
  },
  cloudflare: {
    name: 'eurobonus-finder',
    account_id: '9bb60f07285e4eae0c61d0a3db0e7fd7',
    routes: [{ pattern: 'eurobonus.pompa.se', custom_domain: true }],
    // Smart Placement: run the Worker near the database, not near the visitor.
    placement: { mode: 'smart' },
    // Keeps our own `void/log` lines. Invocation logs are off: they hold the URL and IP address of each request.
    observability: { enabled: true, logs: { invocation_logs: false } },
  },
});
