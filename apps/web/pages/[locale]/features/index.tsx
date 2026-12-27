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

/** A bento grid: the main selling points in the large tiles. The landing page links to tiles by `id`. */
export default function FeaturesPage() {
  const { locale } = useShared();
  return (
    <main className="wide">
      <Hero title={<Trans>Features</Trans>}>
        <p>
          <Trans>Everything EuroBonus Finder does for you while you shop in Safari.</Trans>
        </p>
      </Hero>

      <div className="bento">
        <Tile
          id="google"
          size="large"
          visual={<GoogleVisual />}
          title={<Trans>Find partners on Google</Trans>}
        >
          <Trans>Shops that give points get an EB mark in the search results.</Trans>
        </Tile>
        <Tile
          id="activate"
          size="tall"
          tone="blue"
          visual={<ActivateVisual />}
          title={<Trans>Activate points with a tap</Trans>}
        >
          <Trans>
            The EB button appears in partner shops. Tap it, and carry on where you were.
          </Trans>
        </Tile>
        <Tile
          size="large"
          visual={<ProductsVisual />}
          title={<Trans>Compare points and prices</Trans>}
        >
          <Trans>
            See the points you get and which product is cheapest. Sort by price, or put EuroBonus
            partners first.
          </Trans>
        </Tile>
        <Tile
          id="tracking"
          size="half"
          visual={<TrackingVisual />}
          title={<Trans>See that points are activated</Trans>}
        >
          <Trans>
            On iPhone and iPad, a thin blue line stays at the top. Tap it or pull down to check.
          </Trans>
        </Tile>
        <Tile size="half" visual={<MacVisual />} title={<Trans>A banner on your Mac</Trans>}>
          <Trans>The shop, the points and the button, at the top of the page.</Trans>
        </Tile>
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

function Tile({
  id,
  size = 'small',
  tone,
  visual,
  title,
  children,
}: {
  id?: string;
  size?: 'small' | 'half' | 'large' | 'tall';
  tone?: 'blue' | 'dark';
  visual: ReactNode;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="tile" data-size={size} data-tone={tone}>
      <div className="tile-text">
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      <div className="tile-visual" aria-hidden="true">
        {visual}
      </div>
    </section>
  );
}
