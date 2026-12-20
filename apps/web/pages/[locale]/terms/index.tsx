import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { Card } from '../../../src/ui';
import { localePath } from '../../../src/i18n';
import { repositoryUrl } from '../../../src/links';

export default function TermsPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title={<Trans>Terms</Trans>}>
        <p>
          <Trans>What EuroBonus Finder is, and what it is not.</Trans>
        </p>
      </Hero>

      <Card title={<Trans>Disclaimer</Trans>}>
        <p>
          <Trans>
            EuroBonus Finder for Safari is an independent, unofficial, open-source project. It is{' '}
            <strong>not</strong> sponsored, endorsed by, or affiliated with:
          </Trans>
        </p>
        <ul>
          <li>
            <Trans>
              <strong>SAS, Scandinavian Airlines</strong>, or the <strong>EuroBonus</strong> loyalty
              program.
            </Trans>
          </li>
          <li>
            <Trans>Any of the shopping partners listed in SAS's public partner data.</Trans>
          </li>
        </ul>
        <p>
          <Trans>
            The trademarks "EuroBonus", "SAS", and any partner names, logos, or domain references
            shown in the extension belong to their respective owners and are used here only to
            describe what the extension does (nominative fair use).
          </Trans>
        </p>
      </Card>

      <Card title={<Trans>Points</Trans>}>
        <p>
          <Trans>
            SAS and its partners decide which purchases earn points and credit them. EuroBonus
            Finder shows the public partner list and opens SAS Online Shopping for you; it cannot
            promise that a purchase earns points. Questions about points go to SAS EuroBonus.
          </Trans>
        </p>
      </Card>

      <Card title={<Trans>License</Trans>}>
        <p>
          <Trans>
            EuroBonus Finder is free and open source under the{' '}
            <a href={`${repositoryUrl}/blob/main/LICENSE`}>MIT license</a>, provided as is, without
            warranty of any kind.
          </Trans>
        </p>
        <p>
          <Trans>
            The <a href={localePath(locale, '/privacy/')}>Privacy Policy</a> explains how the app
            handles your data.
          </Trans>
        </p>
      </Card>
    </main>
  );
}
