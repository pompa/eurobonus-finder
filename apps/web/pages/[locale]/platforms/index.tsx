import { Trans } from '@lingui/react/macro';
import { Hero } from '../../../src/Hero';
import { chromeExtensionUrl } from '../../../src/links';
import { minimumIos } from '../../../src/verify/platform';

// The app on a Mac is the iPad app, so its minimum macOS version is the iOS one.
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
              <th scope="col">
                <Trans>Version</Trans>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">iPhone</th>
              <td>
                <Trans>iOS {minimumIos} or later</Trans>
              </td>
            </tr>
            <tr>
              <th scope="row">iPad</th>
              <td>
                <Trans>iPadOS {minimumIos} or later</Trans>
              </td>
            </tr>
            <tr>
              <th scope="row">
                <Trans>Mac with Apple silicon</Trans>
              </th>
              <td>
                <Trans>macOS {minimumIos} or later</Trans>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="page-note">
        <Trans>
          Looking for another platform? We suggest{' '}
          <a href={chromeExtensionUrl}>SAS's official extension</a> for Chrome on a computer.
        </Trans>
      </p>
    </main>
  );
}
