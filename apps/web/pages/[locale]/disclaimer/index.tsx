import { Trans } from '@lingui/react/macro';
import { Hero } from '../../../src/Hero';

export default function DisclaimerPage() {
  return (
    <main>
      <Hero title={<Trans>Disclaimer</Trans>} />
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
    </main>
  );
}
