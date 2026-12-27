import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { ActivateVisual, GoogleVisual, MacVisual, ProductsVisual, TrackingVisual } from './visuals';

export interface FeatureProps {
  visual: ReactNode;
  title: ReactNode;
  children: ReactNode;
}

/** The main features, a section each. On the landing page and the Features page. */
export function CoreFeatures() {
  return (
    <>
      <Showcase visual={<GoogleVisual />} title={<Trans>Find partners on Google</Trans>}>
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
        tone="blue"
        visual={<ActivateVisual />}
        title={<Trans>Activate points with a tap</Trans>}
      >
        <Trans>The EB button appears in partner shops. Tap it, and carry on where you were.</Trans>
      </Showcase>
      <Showcase visual={<TrackingVisual />} title={<Trans>See that points are activated</Trans>}>
        <Trans>
          A banner tells you when EuroBonus is on in the shop. Open the extension from it to see
          more.
        </Trans>
      </Showcase>
      <Showcase visual={<MacVisual />} title={<Trans>A banner on your Mac</Trans>}>
        <Trans>The shop, the points and the button, at the top of the page.</Trans>
      </Showcase>
    </>
  );
}

/** A main feature: its text beside a large picture. The sides alternate down the page. */
function Showcase({ tone, visual, title, children }: FeatureProps & { tone?: 'blue' }) {
  return (
    <section className="showcase">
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
