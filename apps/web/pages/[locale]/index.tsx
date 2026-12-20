import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../src/Hero';
import { localePath } from '../../src/i18n';

const APP_STORE = 'https://link.pompa.se/eb-finder';
const TESTFLIGHT = 'https://link.pompa.se/eb-testflight';
const CHROME_EXTENSION =
  'https://chromewebstore.google.com/detail/sas-eurobonus-finder/mkodkaejnhpkbmlgdbnimeaakobcoegn';
const NEW_ISSUE = 'https://github.com/pompa/eurobonus-finder/issues/new';

export default function LandingPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title="EuroBonus Finder">
        <p>
          <Trans>
            EuroBonus Finder is a Safari Web Extension that taps you on the shoulder when a shop is
            a <strong>SAS EuroBonus</strong> partner, right in Safari on your{' '}
            <strong>iPhone and iPad</strong>. One tap to log in via SAS, shop as usual, and watch
            the points roll in.
          </Trans>
        </p>
        <p className="badges">
          <a href={APP_STORE}>
            <img
              alt="App Store"
              src="https://img.shields.io/badge/App%20Store-0071E3?style=for-the-badge&logo=appstore&logoColor=white"
            />
          </a>{' '}
          <a href={TESTFLIGHT}>
            <img alt="TestFlight beta" src="/badges/testflight.svg" />
          </a>
        </p>
      </Hero>

      <h2>
        <Trans>Why it exists</Trans>
      </h2>
      <p>
        <Trans>
          My wife and I shop almost entirely on our phones, and we kept discovering <em>after</em>{' '}
          checkout that the store was a EuroBonus partner all along. Tons of points, gone. Poof.
        </Trans>
      </p>
      <p>
        <Trans>
          SAS has an official{' '}
          <a href={CHROME_EXTENSION}>
            <strong>"SAS EuroBonus Finder" for Chrome</strong>
          </a>{' '}
          that solves exactly this… on desktop Chrome only. Nothing for the phone in your hand. So I
          built the missing piece.
        </Trans>
      </p>

      <h2>
        <Trans>Highlights</Trans>
      </h2>
      <ul>
        <li>
          <Trans>
            <strong>Works where the official one doesn't</strong>: Safari on iPhone and iPad, the
            places you actually shop.
          </Trans>
        </li>
        <li>
          <Trans>
            <strong>Same data as the official extension</strong>: we read the same partner list SAS
            uses for its own Chrome extension, so shops and points are always up to date.
          </Trans>
        </li>
      </ul>

      <h2>
        <Trans>How it works</Trans>
      </h2>
      <ol>
        <li>
          <Trans>
            <strong>Get the app</strong> from the <a href={APP_STORE}>App Store</a> on your iPhone
            or iPad, or join the beta via <a href={TESTFLIGHT}>TestFlight</a> to try new features
            first.
          </Trans>
        </li>
        <li>
          <Trans>
            <strong>Enable the extension</strong> in Settings → Apps → Safari → Extensions, and
            allow it on all websites.
          </Trans>
        </li>
        <li>
          <Trans>
            <strong>Shop as usual.</strong> When a site earns EuroBonus points, EuroBonus Finder
            gives you a nudge to log in via SAS first. That's it: points secured.
          </Trans>
        </li>
      </ol>

      <h2>
        <Trans>Feedback</Trans>
      </h2>
      <p>
        <Trans>
          Found a bug? A partner site acting weird? A feature you're dying for?{' '}
          <a href={NEW_ISSUE}>Open an issue</a> on GitHub.
        </Trans>
      </p>

      <h2>
        <Trans>Legal</Trans>
      </h2>
      <p>
        <Trans>
          EuroBonus Finder is an independent project, <strong>not</strong> affiliated with SAS,
          EuroBonus, or any of the shopping partners. Full notice:{' '}
          <a href={localePath(locale, '/disclaimer/')}>Disclaimer</a>.
        </Trans>
      </p>
      <p>
        <Trans>
          No accounts, no tracking, no ads. What the app does and doesn't do with your data:{' '}
          <a href={localePath(locale, '/privacy/')}>Privacy Policy</a>.
        </Trans>
      </p>

      <h2>
        <Trans>Made by</Trans>
      </h2>
      <p>
        Ronald Pompa: <a href="https://link.pompa.se/gh">GitHub</a> ·{' '}
        <a href="https://link.pompa.se/x">X</a> · <a href="https://link.pompa.se/ln">LinkedIn</a>
      </p>
    </main>
  );
}
