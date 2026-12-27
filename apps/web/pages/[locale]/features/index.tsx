import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { CoreFeatures, type FeatureProps } from '../../../src/features/CoreFeatures';
import {
  CookiesVisual,
  DevicesVisual,
  LoginVisual,
  PrivacyVisual,
  RegionsVisual,
  TutorialVisual,
} from '../../../src/features/visuals';
import { Comparison } from '../../../src/features/Comparison';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import { repositoryUrl } from '../../../src/links';

/** The core features, then tiles for the smaller ones. */
export default function FeaturesPage() {
  const { locale } = useShared();
  return (
    <main className="wide">
      <Hero title={<Trans>Features</Trans>}>
        <p>
          <Trans>Everything EuroBonus Finder does for you while you shop in Safari.</Trans>
        </p>
      </Hero>

      <CoreFeatures />

      <h2 className="tiles-title">
        <Trans>Help along the way</Trans>
      </h2>
      <div className="tiles">
        <Tile visual={<LoginVisual />} title={<Trans>Log in and come back</Trans>}>
          <Trans>Log in with SAS, and return to the shop with points activated.</Trans>
        </Tile>
        <Tile visual={<CookiesVisual />} title={<Trans>Help with cookies</Trans>}>
          <Trans>
            Most shops need cookies to register your purchase. EuroBonus Finder often reminds you,
            and you always decide.
          </Trans>
        </Tile>
        <Tile visual={<TutorialVisual />} title={<Trans>A guided first try</Trans>}>
          <Trans>A short tutorial in Safari shows you how, one tap at a time.</Trans>
        </Tile>
      </div>

      <h2 className="tiles-title">
        <Trans>Made for you</Trans>
      </h2>
      <div className="tiles">
        <Tile visual={<RegionsVisual />} title={<Trans>Four countries, five languages</Trans>}>
          <Trans>
            Partners in Sweden, Norway, Denmark and Finland. iCloud keeps your region the same on
            all your devices.
          </Trans>
        </Tile>
        <Tile visual={<DevicesVisual />} title={<Trans>On all your Apple devices</Trans>}>
          <Trans>
            One free app for iPhone, iPad and Mac. See{' '}
            <a href={localePath(locale, '/platforms/')}>which versions we support</a>.
          </Trans>
        </Tile>
        <Tile tone="dark" visual={<PrivacyVisual />} title={<Trans>Private by design</Trans>}>
          <Trans>
            No ads, and we never see which websites you visit. Read the{' '}
            <a href={localePath(locale, '/privacy/')}>Privacy Policy</a> or the{' '}
            <a href={repositoryUrl}>open source code</a>.
          </Trans>
        </Tile>
      </div>

      <h2 className="tiles-title">
        <Trans>Compared with SAS EuroBonus Finder</Trans>
      </h2>
      <Comparison />
    </main>
  );
}

/** A smaller feature. */
function Tile({ tone, visual, title, children }: FeatureProps & { tone?: 'dark' }) {
  return (
    <section className="tile" data-tone={tone}>
      <div className="tile-text">
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
      <div className="tile-visual" aria-hidden="true">
        {visual}
      </div>
    </section>
  );
}
