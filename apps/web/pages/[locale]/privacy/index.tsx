import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import { repositoryUrl } from '../../../src/links';

export default function PrivacyPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title={<Trans>Privacy Policy</Trans>}>
        <p>
          <Trans>
            EuroBonus Finder has no accounts, no advertising and no analytics. Your browsing stays
            on your device. This page explains exactly what happens, because "we respect your
            privacy" is not an explanation.
          </Trans>
        </p>
        <p>
          <em>
            <Trans>Last updated: 27 December 2026.</Trans>
          </em>
        </p>
      </Hero>

      <h2>
        <Trans>The short version</Trans>
      </h2>
      <ul>
        <li>
          <Trans>
            The extension checks <strong>on your device</strong> whether the site you are on is a
            EuroBonus partner. That check never leaves your device.
          </Trans>
        </li>
        <li>
          <Trans>
            The app makes <strong>one</strong> kind of network request: downloading the public list
            of partner shops. It is the same list for everyone in your market and carries no
            identifier for you.
          </Trans>
        </li>
        <li>
          <Trans>Nothing is collected, stored on a server, profiled, sold, or shared.</Trans>
        </li>
      </ul>

      <h2>
        <Trans>What stays on your device</Trans>
      </h2>
      <p>
        <Trans>The extension keeps a few things in Safari's local extension storage:</Trans>
      </p>
      <ul>
        <li>
          <Trans>
            <strong>Your market</strong> (Sweden, Norway, Denmark or Finland), so it loads the right
            partner list.
          </Trans>
        </li>
        <li>
          <Trans>
            <strong>A stored copy of the partner list</strong>, refreshed a few times a day.
          </Trans>
        </li>
        <li>
          <Trans>
            <strong>Which one-time tips you have already seen</strong>, so they do not repeat.
          </Trans>
        </li>
        <li>
          <Trans>
            <strong>When you last activated a partner</strong>, so the extension can show whether
            points are being tracked.
          </Trans>
        </li>
      </ul>
      <p>
        <Trans>
          To see whether a site earns points, the extension reads the{' '}
          <strong>address of the page you are on</strong> (the domain and the first part of the
          path) and, on Google results pages, the links in the results so it can badge partner
          shops. This all happens inside Safari on your device and is matched against the cached
          list. It is never transmitted, logged, or written down anywhere.
        </Trans>
      </p>
      <p>
        <Trans>Deleting the app removes all of it. There is nothing else to clear.</Trans>
      </p>

      <h2>
        <Trans>The one network request</Trans>
      </h2>
      <p>
        <Trans>
          The extension downloads the partner list of your market from our own server, a few times a
          day. The list is identical for every user and is requested with cookies and credentials
          explicitly turned off. The request contains{' '}
          <strong>
            no user identifier from us, no page address, and no information about what you were
            browsing
          </strong>
          ; the only thing it says is which of the four markets you picked. Matching a website to a
          partner happens on your device.
        </Trans>
      </p>
      <p>
        <Trans>
          The server is a Cloudflare Worker with a database that holds only the public partner list.
          As with any request to any website, Cloudflare necessarily sees the connecting IP address
          in order to deliver the list; we do not use it to identify you, and we build no profile or
          record about you from it.
        </Trans>
      </p>
      <p>
        <Trans>
          App versions from before December 2026 download the same list as a static file from{' '}
          <code>eb-feed.pompa.se</code>, under the same terms.
        </Trans>
      </p>
      <p>
        <Trans>
          The partner list itself is public information published by SAS, which our scheduled job
          fetches once a night. That job runs on a timer and never sees a user request.
        </Trans>
      </p>

      <h2>
        <Trans>Leaving for SAS</Trans>
      </h2>
      <p>
        <Trans>
          Tapping <strong>Log in & earn</strong> opens SAS's own website in Safari. From that moment
          you are on a SAS page, and{' '}
          <a href="https://www.sas.se/legal/privacy-policy/">SAS's privacy policy</a> applies to
          what happens there. EuroBonus Finder does not follow you, and cannot see what you bought.
          On SAS Online Shopping the extension reads your login there and keeps it in Safari's
          memory until Safari closes; it is not written to disk and is not sent to us. We never
          receive your EuroBonus number, your points balance, or your purchases.
        </Trans>
      </p>

      <h2>
        <Trans>This website</Trans>
      </h2>
      <p>
        <Trans>
          eurobonus.pompa.se uses <a href="https://openpanel.dev">OpenPanel</a> for basic,
          aggregated visitor statistics: page views and referrers, without cookies and without
          cross-site tracking. The app and the extension include none of this; the analytics exist
          only on the website you are reading now.
        </Trans>
      </p>
      <p>
        <Trans>
          If you switch between light and dark mode in the footer, your browser remembers the choice
          for this website. It is not sent to us.
        </Trans>
      </p>

      <h2>
        <Trans>Children</Trans>
      </h2>
      <p>
        <Trans>
          EuroBonus Finder is a shopping utility, is not directed at children, and knowingly
          collects no data from anyone, children included.
        </Trans>
      </p>

      <h2>
        <Trans>Your rights</Trans>
      </h2>
      <p>
        <Trans>
          Because nothing about you is ever collected, there is nothing held about you to access,
          correct, export, or delete. Deleting the app deletes the on-device data described above.
        </Trans>
      </p>

      <h2>
        <Trans>Changes</Trans>
      </h2>
      <p>
        <Trans>
          If this policy changes, the updated version is published here and the date at the top
          changes with it. The history of every change is public in{' '}
          <a href={`${repositoryUrl}/commits`}>this repository</a>.
        </Trans>
      </p>

      <h2>
        <Trans>Contact</Trans>
      </h2>
      <p>
        <Trans>
          Questions about privacy: <strong>support@pompa.se</strong>, or{' '}
          <a href={`${repositoryUrl}/issues/new`}>open an issue</a>.
        </Trans>
      </p>
      <p>
        <Trans>
          EuroBonus Finder is an independent project and is not affiliated with SAS, EuroBonus, or
          any shopping partner. See the <a href={localePath(locale, '/terms/')}>terms</a>.
        </Trans>
      </p>
    </main>
  );
}
