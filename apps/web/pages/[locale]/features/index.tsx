import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import type { ReactNode } from 'react';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import {
  CheckIcon,
  DevicesIcon,
  SearchIcon,
  ShieldIcon,
  SparkIcon,
  TapIcon,
} from '../../../src/icons';
import { repositoryUrl } from '../../../src/links';
import { GetTheApp } from '../../../src/SiteHeader';
import { Card, CardIcon } from '../../../src/ui';

/** The landing page links to the groups by `id`. */
export default function FeaturesPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title={<Trans>Features</Trans>}>
        <p>
          <Trans>Everything EuroBonus Finder does for you while you shop in Safari.</Trans>
        </p>
      </Hero>

      <Group id="google" icon={<SearchIcon />} title={<Trans>Find partners on Google</Trans>}>
        <Feature title={<Trans>Partners stand out</Trans>}>
          <Trans>
            Shops that give EuroBonus points get an EB mark in the search results, so you can pick
            one before you click.
          </Trans>
        </Feature>
        <Feature title={<Trans>Points on products</Trans>}>
          <Trans>Product cards from partners show how many points the purchase gives.</Trans>
        </Feature>
        <Feature title={<Trans>Cheapest first</Trans>}>
          <Trans>
            Product cards are ranked by price, with a star on the cheapest. Delivery is included
            when Google shows it.
          </Trans>
        </Feature>
        <Feature title={<Trans>Sort your way</Trans>}>
          <Trans>Sort a row of products by price, or put EuroBonus partners first.</Trans>
        </Feature>
      </Group>

      <Group id="activate" icon={<TapIcon />} title={<Trans>Activate points with a tap</Trans>}>
        <Feature title={<Trans>A button in the shop</Trans>}>
          <Trans>
            On a partner's website, a small EB button shows the next step. On a Mac it is a banner
            at the top of the page.
          </Trans>
        </Feature>
        <Feature title={<Trans>Stay where you are</Trans>}>
          <Trans>
            Tap to activate points, and carry on from the same page. No detour through the SAS shop
            list.
          </Trans>
        </Feature>
        <Feature title={<Trans>Log in and come back</Trans>}>
          <Trans>
            Not logged in? The button takes you to the SAS login, then back to the shop with points
            activated.
          </Trans>
        </Feature>
      </Group>

      <Group id="tracking" icon={<SparkIcon />} title={<Trans>See that points are tracked</Trans>}>
        <Feature title={<Trans>A blue line at the top</Trans>}>
          <Trans>
            On iPhone and iPad, a thin blue line shows that your visit is being tracked for points.
            Tap it or pull down to check.
          </Trans>
        </Feature>
        <Feature title={<Trans>Help with cookies</Trans>}>
          <Trans>
            Shops need cookies to track your purchase. On many shops, EuroBonus Finder reminds you
            to accept them. The choice is always yours.
          </Trans>
        </Feature>
      </Group>

      <Group id="devices" icon={<DevicesIcon />} title={<Trans>At home on your devices</Trans>}>
        <Feature title={<Trans>iPhone, iPad and Mac</Trans>}>
          <Trans>
            One free app for Safari on all three. See{' '}
            <a href={localePath(locale, '/platforms/')}>which versions we support</a>.
          </Trans>
        </Feature>
        <Feature title={<Trans>Four countries, five languages</Trans>}>
          <Trans>
            Partners in Sweden, Norway, Denmark and Finland. The app speaks English, Swedish,
            Norwegian, Danish and Finnish.
          </Trans>
        </Feature>
        <Feature title={<Trans>Your region follows you</Trans>}>
          <Trans>Choose it on one device, and iCloud brings it to the others.</Trans>
        </Feature>
        <Feature title={<Trans>A guided first try</Trans>}>
          <Trans>A short tutorial in Safari walks you through it, one tap at a time.</Trans>
        </Feature>
      </Group>

      <Group id="privacy" icon={<ShieldIcon />} title={<Trans>Private by design</Trans>}>
        <Feature title={<Trans>Checked on your device</Trans>}>
          <Trans>
            Your device checks whether a shop is a partner. We never see which websites you visit.
          </Trans>
        </Feature>
        <Feature title={<Trans>No ads, no extra account</Trans>}>
          <Trans>
            You only need your EuroBonus account, and you log in with SAS. Read the{' '}
            <a href={localePath(locale, '/privacy/')}>Privacy Policy</a>.
          </Trans>
        </Feature>
        <Feature title={<Trans>Open source</Trans>}>
          <Trans>
            Anyone can read the code on <a href={repositoryUrl}>GitHub</a>.
          </Trans>
        </Feature>
      </Group>

      <p className="page-action">
        <GetTheApp size="large" />
      </p>
    </main>
  );
}

function Group({
  id,
  icon,
  title,
  children,
}: {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card id={id} icon={<CardIcon>{icon}</CardIcon>} title={title}>
      <ul className="feature-list">{children}</ul>
    </Card>
  );
}

function Feature({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <li>
      <CheckIcon />
      <div>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </li>
  );
}
