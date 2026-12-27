import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { Hero } from '../../../src/Hero';
import { CheckIcon, CrossIcon } from '../../../src/icons';
import { chromeExtensionUrl } from '../../../src/links';
import { minimumIos } from '../../../src/verify/platform';

export default function PlatformsPage() {
  return (
    <main>
      <Hero title={<Trans>Where it runs</Trans>}>
        <p>
          <Trans>EuroBonus Finder is an extension for Safari on iPhone, iPad and Mac.</Trans>
        </p>
      </Hero>

      <div className="coach-card panel">
        <table className="platforms">
          <thead>
            <tr>
              <th scope="col">
                <Trans>Device</Trans>
              </th>
              <th scope="col">Safari</th>
              <th scope="col">
                <Trans>Other browsers</Trans>
              </th>
              <th scope="col">
                <Trans>Needs</Trans>
              </th>
            </tr>
          </thead>
          <tbody>
            <Platform name="iPhone" safari needs={<Trans>iOS {minimumIos} or later</Trans>} />
            <Platform name="iPad" safari needs={<Trans>iPadOS {minimumIos} or later</Trans>} />
            <Platform name="Mac" safari needs={<Trans>Apple silicon</Trans>} />
            <Platform name="Android" />
            <Platform name="Windows, Linux" />
          </tbody>
        </table>
      </div>

      <p className="platforms-note">
        <Trans>
          Using Chrome on a computer? SAS has its own{' '}
          <a href={chromeExtensionUrl}>EuroBonus Finder for Chrome</a>.
        </Trans>
      </p>
    </main>
  );
}

/** One device. No other browser than Safari runs the extension. */
function Platform({
  name,
  safari = false,
  needs = '–',
}: {
  name: string;
  safari?: boolean;
  needs?: ReactNode;
}) {
  return (
    <tr>
      <th scope="row">{name}</th>
      <td>
        <Works yes={safari} />
      </td>
      <td>
        <Works yes={false} />
      </td>
      <td>{needs}</td>
    </tr>
  );
}

function Works({ yes }: { yes: boolean }) {
  return (
    <span className="works" data-works={yes ? 'yes' : 'no'}>
      {yes ? <CheckIcon /> : <CrossIcon />}
      {yes ? <Trans>Yes</Trans> : <Trans>No</Trans>}
    </span>
  );
}
