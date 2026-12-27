import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import type { ReactNode } from 'react';
import {
  ActivateVisual,
  CookiesVisual,
  DevicesVisual,
  GoogleVisual,
  LoginVisual,
  MacVisual,
  PrivacyVisual,
  ProductsVisual,
  RegionsVisual,
  TrackingVisual,
  TutorialVisual,
} from '../../../src/features/visuals';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import { repositoryUrl } from '../../../src/links';
import { GetTheApp } from '../../../src/SiteHeader';

/**
 * The main features have a section each; the smaller ones share the tiles below. The landing page
 * links to both by `id`.
 */
export default function FeaturesPage() {
  const { locale } = useShared();
  return (
    <main className="wide">
      <Hero title={<Trans>Features</Trans>}>
        <p>
          <Trans>Everything EuroBonus Finder does for you while you shop in Safari.</Trans>
        </p>
      </Hero>

      <Showcase
        id="google"
        visual={<GoogleVisual />}
        title={<Trans>Find partners on Google</Trans>}
      >
        <Trans>
          Shops that give EuroBonus points get an EB mark in the search results, so you can pick one
          before you click.
        </Trans>
      </Showcase>
      <Showcase visual={<ProductsVisual />} title={<Trans>Compare points and prices</Trans>}>
        <Trans>
          Right in Google's search results, see how many points you get on products from partners,
          and which product is cheapest. Sort by price, or put EuroBonus partners first.
        </Trans>
      </Showcase>
      <Showcase
        id="activate"
        tone="blue"
        visual={<ActivateVisual />}
        title={<Trans>Activate points with a tap</Trans>}
      >
        <Trans>The EB button appears in partner shops. Tap it, and carry on where you were.</Trans>
      </Showcase>
      <Showcase
        id="tracking"
        visual={<TrackingVisual />}
        title={<Trans>See that points are activated</Trans>}
      >
        <Trans>
          On iPhone and iPad, a thin blue line stays at the top. Tap it or pull down to check.
        </Trans>
      </Showcase>
      <Showcase visual={<MacVisual />} title={<Trans>A banner on your Mac</Trans>}>
        <Trans>The shop, the points and the button, at the top of the page.</Trans>
      </Showcase>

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
        <Tile
          id="privacy"
          tone="dark"
          visual={<PrivacyVisual />}
          title={<Trans>Private by design</Trans>}
        >
          <Trans>
            No ads, and we never see which websites you visit. Read the{' '}
            <a href={localePath(locale, '/privacy/')}>Privacy Policy</a> or the{' '}
            <a href={repositoryUrl}>open source code</a>.
          </Trans>
        </Tile>
      </div>

      <p className="page-action">
        <GetTheApp size="large" />
      </p>
    </main>
  );
}

interface FeatureProps {
  id?: string;
  visual: ReactNode;
  title: ReactNode;
  children: ReactNode;
}

/** A main feature: its text beside a large picture. The sides alternate down the page. */
function Showcase({ id, tone, visual, title, children }: FeatureProps & { tone?: 'blue' }) {
  return (
    <section id={id} className="showcase">
      <div className="showcase-text">
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      <div className="showcase-visual" data-tone={tone} aria-hidden="true">
        {visual}
      </div>
    </section>
  );
}

/** A smaller feature. */
function Tile({ id, tone, visual, title, children }: FeatureProps & { tone?: 'dark' }) {
  return (
    <section id={id} className="tile" data-tone={tone}>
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
