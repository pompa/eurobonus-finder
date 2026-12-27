import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { Accordion, AccordionItem } from '../../../src/ui';
import { localePath } from '../../../src/i18n';
import { VerifyPanel } from '../../../src/verify/VerifyPanel';

/**
 * The Verify page, which the app's Setup opens. It reads where it is open (Safari on iPhone, iPad or Mac,
 * or not) and what the extension tells it. Try its states from the web inspector: `ebVerify.help()`.
 */
export default function VerifyPage() {
  const { locale } = useShared();
  return (
    <main className="verify-page">
      <Hero title={<Trans>Verify extension</Trans>}>
        <p>
          <Trans>This page checks that Safari runs EuroBonus Finder on every website.</Trans>
        </p>
      </Hero>
      <VerifyPanel />

      <h2 className="section-title">
        <Trans>Troubleshooting</Trans>
      </h2>
      <Accordion>
        <AccordionItem title={<Trans>A warning triangle in Safari's settings?</Trans>}>
          <p>
            <Trans>
              A warning triangle next to EuroBonus Finder in Safari's settings means it isn't
              allowed on every website yet. Set <strong>Other Websites</strong> to{' '}
              <strong>Allow</strong>.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Private Browsing?</Trans>}>
          <p>
            <Trans>
              Extensions don't run in Private Browsing unless you allow it. Open{' '}
              <strong>Settings › Apps › Safari › Extensions › EuroBonus Finder</strong> and turn on{' '}
              <strong>Allow in Private Browsing</strong>, or check in a normal tab.
            </Trans>
          </p>
          <p>
            <Trans>
              On a Mac, the same setting is in <strong>Safari › Settings › Extensions</strong>.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Still stuck?</Trans>}>
          <p>
            <Trans>
              Our <a href={localePath(locale, '/support/')}>support page</a> has more answers, and
              ways to reach us.
            </Trans>
          </p>
        </AccordionItem>
      </Accordion>
    </main>
  );
}
