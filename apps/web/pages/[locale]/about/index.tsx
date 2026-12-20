import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { Card, CardActions, LinkButton } from '../../../src/ui';
import { localePath } from '../../../src/i18n';
import { chromeExtensionUrl, repositoryUrl } from '../../../src/links';

export default function AboutPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title={<Trans>About</Trans>}>
        <p>
          <Trans>Why EuroBonus Finder exists, and who makes it.</Trans>
        </p>
      </Hero>

      <Card title={<Trans>Why it exists</Trans>}>
        <p>
          <Trans>
            My wife and I shop almost entirely on our phones, and we kept discovering <em>after</em>{' '}
            checkout that the store was a EuroBonus partner all along. Tons of points, gone. Poof.
          </Trans>
        </p>
        <p>
          <Trans>
            SAS has an official{' '}
            <a href={chromeExtensionUrl}>
              <strong>"SAS EuroBonus Finder" for Chrome</strong>
            </a>{' '}
            that solves exactly this… on desktop Chrome only. Nothing for the phone in your hand. So
            I built the missing piece.
          </Trans>
        </p>
      </Card>

      <Card title={<Trans>Independent and open source</Trans>}>
        <p>
          <Trans>
            EuroBonus Finder is an independent project, <strong>not</strong> affiliated with SAS,
            EuroBonus, or any of the shopping partners. Full notice:{' '}
            <a href={localePath(locale, '/terms/')}>Terms</a>.
          </Trans>
        </p>
        <p>
          <Trans>
            The code is open source under the MIT license. Read it on{' '}
            <a href={repositoryUrl}>GitHub</a>.
          </Trans>
        </p>
      </Card>

      <Card title={<Trans>Made by</Trans>}>
        <p>Ronald Pompa</p>
        <CardActions>
          <LinkButton variant="secondary" href="https://link.pompa.se/gh">
            GitHub
          </LinkButton>
          <LinkButton variant="secondary" href="https://link.pompa.se/x">
            X
          </LinkButton>
          <LinkButton variant="secondary" href="https://link.pompa.se/ln">
            LinkedIn
          </LinkButton>
        </CardActions>
      </Card>
    </main>
  );
}
