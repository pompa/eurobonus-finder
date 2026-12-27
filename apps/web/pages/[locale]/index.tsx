import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../src/Hero';
import { GetTheApp } from '../../src/SiteHeader';
import { Card, CardActions, CardIcon, LinkButton } from '../../src/ui';
import { localePath } from '../../src/i18n';
import { ArrowRightIcon, SafariIcon, ShieldIcon, SparkIcon } from '../../src/icons';

export default function LandingPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title="EuroBonus Finder" icon>
        <p>
          <Trans>
            EuroBonus Finder is a Safari Web Extension that taps you on the shoulder when a shop is
            a <strong>SAS EuroBonus</strong> partner, right in Safari on your{' '}
            <strong>iPhone, iPad and Mac</strong>. One tap to log in via SAS, shop as usual, and
            watch the points roll in.
          </Trans>
        </p>
        <p className="hero-actions">
          <GetTheApp size="large" />
          <LinkButton
            variant="secondary"
            size="large"
            className="app-store-only"
            href={localePath(locale, '/downloads/')}
          >
            <Trans>Beta and downloads</Trans>
          </LinkButton>
        </p>
      </Hero>

      <div className="features">
        <Card
          icon={
            <CardIcon>
              <SafariIcon />
            </CardIcon>
          }
          title={<Trans>Works where the official one doesn't</Trans>}
        >
          <p>
            <Trans>Safari on iPhone, iPad and Mac, the places you actually shop.</Trans>
          </p>
        </Card>
        <Card
          icon={
            <CardIcon>
              <SparkIcon />
            </CardIcon>
          }
          title={<Trans>Same data as the official extension</Trans>}
        >
          <p>
            <Trans>
              We read the same partner list SAS uses for its own Chrome extension, so shops and
              points are always up to date.
            </Trans>
          </p>
        </Card>
        <Card
          icon={
            <CardIcon>
              <ShieldIcon />
            </CardIcon>
          }
          title={<Trans>Private by design</Trans>}
        >
          <p>
            <Trans>
              No accounts, no tracking, no ads. The check runs on your device.{' '}
              <a href={localePath(locale, '/privacy/')}>Privacy Policy</a>
            </Trans>
          </p>
        </Card>
      </div>

      <h2 className="section-title">
        <Trans>How it works</Trans>
      </h2>
      <ol className="steps">
        <li className="card">
          <span className="step-number">1</span>
          <span>
            <Trans>
              <strong>Get the app</strong> from the App Store on your iPhone, iPad or Mac.
            </Trans>
          </span>
        </li>
        <li className="card">
          <span className="step-number">2</span>
          <span>
            <Trans>
              <strong>Enable the extension</strong> in Settings → Apps → Safari → Extensions, and
              allow it on all websites. On a Mac: Safari → Settings → Extensions.
            </Trans>
          </span>
        </li>
        <li className="card">
          <span className="step-number">3</span>
          <span>
            <Trans>
              <strong>Shop as usual.</strong> When a site earns EuroBonus points, EuroBonus Finder
              gives you a nudge to log in via SAS first. That's it: points secured.
            </Trans>
          </span>
        </li>
      </ol>

      <Card className="callout" title={<Trans>Why it exists</Trans>}>
        <p>
          <Trans>
            My wife and I shop almost entirely on our phones, and we kept discovering <em>after</em>{' '}
            checkout that the store was a EuroBonus partner all along. Tons of points, gone. Poof.
          </Trans>
        </p>
        <CardActions>
          <LinkButton variant="secondary" href={localePath(locale, '/about/')}>
            <Trans>Read the story</Trans>
            <ArrowRightIcon />
          </LinkButton>
        </CardActions>
      </Card>
    </main>
  );
}
