import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { Accordion, AccordionItem, Card, CardActions, CardIcon, LinkButton } from '../../../src/ui';
import { localePath } from '../../../src/i18n';
import { ArrowRightIcon, BugIcon, MailIcon, SafariIcon } from '../../../src/icons';
import { appleExtensionsGuide, newIssueUrl, supportEmail, supportMailto } from '../../../src/links';

export default function SupportPage() {
  const { locale, language } = useShared();
  return (
    <main>
      <Hero title={<Trans>Support</Trans>}>
        <p>
          <Trans>Something not working? Start here.</Trans>
        </p>
      </Hero>

      <div className="features">
        <Card
          icon={
            <CardIcon>
              <SafariIcon />
            </CardIcon>
          }
          title={<Trans>Check the extension</Trans>}
        >
          <p>
            <Trans>
              Open the Verify page in Safari to see whether the extension runs everywhere.
            </Trans>
          </p>
          <CardActions>
            <LinkButton variant="primary" href={localePath(locale, '/verify/')}>
              <Trans>Verify extension</Trans>
              <ArrowRightIcon />
            </LinkButton>
          </CardActions>
        </Card>
        <Card
          icon={
            <CardIcon>
              <BugIcon />
            </CardIcon>
          }
          title={<Trans>Feedback</Trans>}
        >
          <p>
            <Trans>
              Found a bug? A partner site acting weird? A feature you're dying for? Open an issue on
              GitHub.
            </Trans>
          </p>
          <CardActions>
            <LinkButton variant="secondary" href={newIssueUrl}>
              <Trans>Open an issue</Trans>
            </LinkButton>
          </CardActions>
        </Card>
        <Card
          icon={
            <CardIcon>
              <MailIcon />
            </CardIcon>
          }
          title={<Trans>Email</Trans>}
        >
          <p>
            <Trans>Rather write? We read every message and answer as soon as we can.</Trans>
          </p>
          <CardActions>
            <LinkButton variant="secondary" href={supportMailto}>
              {supportEmail}
            </LinkButton>
          </CardActions>
        </Card>
      </div>

      <h2 className="section-title">
        <Trans>Common questions</Trans>
      </h2>
      <Accordion>
        <AccordionItem title={<Trans>I don't see the EB button in a shop</Trans>}>
          <p>
            <Trans>
              Did you close the button with ×? Open the shop in a new tab. Also check that the app
              is set to the region you shop in.
            </Trans>
          </p>
          <p>
            <Trans>
              Safari decides where extensions may run. Open{' '}
              <strong>Settings › Apps › Safari › Extensions › EuroBonus Finder</strong> and set{' '}
              <strong>Other Websites</strong> to <strong>Allow</strong>. Then open the{' '}
              <a href={localePath(locale, '/verify/')}>Verify page</a> to check.
            </Trans>
          </p>
          <p>
            <Trans>
              On a Mac, open <strong>Safari › Settings › Extensions</strong>, select{' '}
              <strong>EuroBonus Finder</strong> and click <strong>Edit Websites…</strong>. Then set{' '}
              <strong>When visiting other websites</strong> to <strong>Allow</strong>.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>A shop is missing, or its points are wrong</Trans>}>
          <p>
            <Trans>
              The list comes from SAS Online Shopping and is updated each night. See the{' '}
              <a href={localePath(locale, '/partners/')}>partner list</a>. If it still looks wrong
              after a day, open an issue.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>My points haven't arrived</Trans>}>
          <p>
            <Trans>
              SAS and the partner credit the points, not EuroBonus Finder, and it can take a while.
              Questions about a purchase go to SAS EuroBonus.
            </Trans>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Does it work in Chrome or on Android?</Trans>}>
          <p>
            <Trans>
              No. EuroBonus Finder is a Safari extension for iPhone, iPad and Mac. In Chrome on a
              computer, SAS's own extension does the same job.
            </Trans>
          </p>
          <p>
            <a href={localePath(locale, '/platforms/')}>
              <Trans>Where it runs</Trans>
            </a>
          </p>
        </AccordionItem>
        <AccordionItem title={<Trans>Apple's guide to Safari extensions</Trans>}>
          <p>
            <a href={appleExtensionsGuide[language]}>
              <Trans>Get extensions to customize Safari on iPhone</Trans>
            </a>
          </p>
        </AccordionItem>
      </Accordion>
    </main>
  );
}
