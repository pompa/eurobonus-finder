import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { ExtensionStatus } from '../../../src/ExtensionStatus';
import { Hero } from '../../../src/Hero';

// Apple's guide exists in these languages.
const appleLocales = { en: 'en-us', sv: 'sv-se' };

export default function TestExtensionPage() {
  const { language } = useShared();
  return (
    <main>
      <Hero title={<Trans>Test the extension</Trans>}>
        <p>
          <Trans>This page checks whether Safari lets EuroBonus Finder run on every website.</Trans>
        </p>
      </Hero>
      <ExtensionStatus />

      <h2>
        <Trans>Troubleshooting</Trans>
      </h2>
      <details>
        <summary>
          <Trans>Nothing happens?</Trans>
        </summary>
        <p>
          <Trans>
            Safari decides where extensions may run. To allow EuroBonus Finder everywhere:
          </Trans>
        </p>
        <ol>
          <li>
            <Trans>
              Look for the puzzle-piece icon in Safari's address bar. Tap it, choose{' '}
              <strong>Always Allow</strong>, then <strong>Always Allow on Every Website</strong>.
            </Trans>
          </li>
          <li>
            <Trans>
              Or open <strong>Settings › Apps › Safari › Extensions › EuroBonus Finder</strong> and
              set <strong>Other Websites</strong> to <strong>Allow</strong>.
            </Trans>
          </li>
          <li>
            <Trans>
              A warning triangle next to EuroBonus Finder in Safari's settings means it isn't
              allowed everywhere yet.
            </Trans>
          </li>
        </ol>
        <p>
          <Trans>Then reload this page.</Trans>
        </p>
      </details>
      <details>
        <summary>
          <Trans>Only this website?</Trans>
        </summary>
        <p>
          <Trans>
            If the page says "Almost there", Safari allows the extension here but not on other
            sites. Open <strong>Settings › Apps › Safari › Extensions › EuroBonus Finder</strong>{' '}
            and set <strong>Other Websites</strong> to <strong>Allow</strong>.
          </Trans>
        </p>
      </details>
      <details>
        <summary>
          <Trans>Still stuck?</Trans>
        </summary>
        <ul>
          <li>
            <Trans>
              Apple's guide:{' '}
              <a href={`https://support.apple.com/${appleLocales[language]}/102343`}>
                Get extensions to customize Safari on iPhone
              </a>
            </Trans>
          </li>
          <li>
            <Trans>
              Email <a href="mailto:support+ebfinder@pompa.se">support@pompa.se</a> and we'll sort
              it out.
            </Trans>
          </li>
        </ul>
      </details>
    </main>
  );
}
