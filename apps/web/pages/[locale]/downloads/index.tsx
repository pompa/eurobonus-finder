import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import type { ReactNode } from 'react';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import { DownloadIcon } from '../../../src/icons';
import { appStoreUrl, testFlightAppUrl, testFlightUrl } from '../../../src/links';
import { AppStoreIcon, TestFlightIcon } from '../../../src/storeIcons';
import { Card, CardActions, LinkButton } from '../../../src/ui';

export default function DownloadsPage() {
  const { locale } = useShared();

  return (
    <main>
      <Hero title={<Trans>Downloads</Trans>} icon={<AppStoreIcon />}>
        <p>
          <Trans>EuroBonus Finder is free, for iPhone, iPad and Mac.</Trans>
        </p>
        <p className="hero-actions">
          <LinkButton variant="primary" size="large" href={appStoreUrl}>
            <DownloadIcon />
            <Trans>Download from App Store</Trans>
          </LinkButton>
        </p>
        <p className="hero-note">
          <a href={localePath(locale, '/platforms/')}>
            <Trans>Which versions we support</Trans>
          </a>
        </p>
      </Hero>

      <h2 className="section-title">
        <Trans>How it works</Trans>
      </h2>
      <ol className="steps">
        <Step number={1}>
          <Trans>
            <strong>Get the app</strong> from the App Store on your iPhone, iPad or Mac.
          </Trans>
        </Step>
        <Step number={2}>
          <Trans>
            <strong>Follow the setup in the app.</strong> It helps you choose your region, turn on
            the extension in Safari and check that it works.
          </Trans>
        </Step>
        <Step number={3}>
          <Trans>
            <strong>Shop as usual in Safari.</strong> When a shop gives points, an EB button
            appears. Tap it before you pay.
          </Trans>
        </Step>
      </ol>

      <Card icon={<TestFlightIcon />} title={<Trans>TestFlight beta</Trans>}>
        <p>
          <Trans>
            For testers: try new features before they are released, and tell us what breaks. Beta
            versions can have bugs.
          </Trans>
        </p>
        <ol className="compact-steps">
          <li>
            <Trans>
              Install <a href={testFlightAppUrl}>TestFlight</a> from the App Store.
            </Trans>
          </li>
          <li>
            <Trans>Open the invitation below on the same device.</Trans>
          </li>
          <li>
            <Trans>Tap Accept, then Install.</Trans>
          </li>
        </ol>
        <CardActions>
          <LinkButton variant="secondary" href={testFlightUrl}>
            <Trans>Join the beta</Trans>
          </LinkButton>
        </CardActions>
      </Card>
    </main>
  );
}

function Step({ number, children }: { number: number; children: ReactNode }) {
  return (
    <li className="card">
      <span className="step-number">{number}</span>
      <span>{children}</span>
    </li>
  );
}
