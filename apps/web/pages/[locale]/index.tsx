import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import type { ReactNode } from 'react';
import { Hero } from '../../src/Hero';
import { localePath } from '../../src/i18n';
import { ArrowRightIcon, SearchIcon, ShieldIcon, SparkIcon, TapIcon } from '../../src/icons';
import { chromeExtensionUrl } from '../../src/links';
import { GetTheApp } from '../../src/SiteHeader';
import { Accordion, AccordionItem, Card, CardIcon, LinkButton } from '../../src/ui';

export default function LandingPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero
        title="EuroBonus Finder"
        icon={<img className="icon eb-icon" src="/icon-256.png" width="112" height="112" alt="" />}
      >
        <p>
          <Trans>
            Never miss your <strong>bonus points</strong> again when you shop.
          </Trans>
        </p>
        <p className="hero-actions">
          <GetTheApp size="large" />
        </p>
        <p className="hero-note">
          <Trans>Free for Safari on iPhone, iPad and Mac</Trans>
        </p>
      </Hero>

      <div className="features benefits">
        <Benefit
          feature="google"
          icon={<SearchIcon />}
          title={<Trans>Find partners on Google</Trans>}
        >
          <Trans>
            See which shops give points right in the search results, and how many you get on
            products.
          </Trans>
        </Benefit>
        <Benefit
          feature="activate"
          icon={<TapIcon />}
          title={<Trans>Activate points with a tap</Trans>}
        >
          <Trans>A button in the shop activates points, and you carry on where you were.</Trans>
        </Benefit>
        <Benefit
          feature="tracking"
          icon={<SparkIcon />}
          title={<Trans>See that points are activated</Trans>}
        >
          <Trans>Check before you pay, instead of finding out afterwards.</Trans>
        </Benefit>
        <Benefit feature="privacy" icon={<ShieldIcon />} title={<Trans>Private by design</Trans>}>
          <Trans>No ads and no extra account. We never see which websites you visit.</Trans>
        </Benefit>
      </div>
      <p className="page-action">
        <LinkButton variant="secondary" href={localePath(locale, '/features/')}>
          <Trans>See all features</Trans>
          <ArrowRightIcon />
        </LinkButton>
      </p>

      <h2 className="section-title">
        <Trans>Common questions</Trans>
      </h2>
      <Accordion>
        <AccordionItem title={<Trans>What does it cost?</Trans>}>
          <p>
            <Trans>Nothing. The app is free, with no ads and no purchases in it.</Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>How do I earn points?</Trans>}>
          <p>
            <Trans>
              Shop in Safari as usual. When the shop is a partner, an EB button appears at the
              bottom of the page, or at the top on a Mac. Tap it before you pay. SAS and the shop
              then add the points to your EuroBonus account, which can take a while.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Do I need a EuroBonus account?</Trans>}>
          <p>
            <Trans>
              Yes, to earn points. Membership is free, and you log in with SAS. You don't need an
              account with us.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Which shops give points?</Trans>}>
          <p>
            <Trans>
              The partners in SAS Online Shopping in Sweden, Norway, Denmark and Finland. We update
              the <a href={localePath(locale, '/partners/')}>partner list</a> every night.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Which devices does it work on?</Trans>}>
          <p>
            <Trans>
              iPhone, iPad and Mac with Apple silicon, in Safari. See{' '}
              <a href={localePath(locale, '/platforms/')}>which versions we support</a>. For other
              computers, SAS has its own <a href={chromeExtensionUrl}>extension for Chrome</a>.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Does it work in the shops' own apps?</Trans>}>
          <p>
            <Trans>
              No. It works on the shops' websites in Safari, not in their apps or in other browsers.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Why does it need access to all websites?</Trans>}>
          <p>
            <Trans>
              Any website can be a partner, so the extension has to check each one. The check
              happens on your device, and we never see which websites you visit. Read the{' '}
              <a href={localePath(locale, '/privacy/')}>Privacy Policy</a>.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Is it made by SAS?</Trans>}>
          <p>
            <Trans>
              No. EuroBonus Finder is an independent project, not affiliated with SAS or EuroBonus.{' '}
              <a href={localePath(locale, '/about/')}>Read why it exists</a>.
            </Trans>
          </p>
        </AccordionItem>
      </Accordion>
      <p className="page-note">
        <Trans>
          More questions? Go to <a href={localePath(locale, '/support/')}>Support</a>.
        </Trans>
      </p>
    </main>
  );
}

/** A card that links to its feature on the Features page. */
function Benefit({
  feature,
  icon,
  title,
  children,
}: {
  feature: string;
  icon: ReactNode;
  title: ReactNode;
  children: ReactNode;
}) {
  const { locale } = useShared();
  return (
    <Card
      icon={<CardIcon>{icon}</CardIcon>}
      title={<a href={`${localePath(locale, '/features/')}#${feature}`}>{title}</a>}
    >
      <p>{children}</p>
    </Card>
  );
}
