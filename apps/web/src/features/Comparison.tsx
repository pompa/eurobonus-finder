import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { chromeExtensionUrl } from '../links';

/**
 * This app beside SAS's own Chrome extension of nearly the same name. What it says about SAS's
 * comes from its Chrome Web Store listing: check it there before changing a row.
 */
export function Comparison() {
  return (
    <>
      <div className="coach-card panel comparison">
        <table className="platforms">
          <thead>
            <tr>
              <td />
              <th scope="col">EuroBonus Finder</th>
              <th scope="col">SAS EuroBonus Finder</th>
            </tr>
          </thead>
          <tbody>
            <Row
              title={<Trans>Runs in</Trans>}
              ours={<Trans>Safari on iPhone, iPad and Mac with Apple silicon</Trans>}
              theirs={<Trans>Chrome on a computer</Trans>}
            />
            <Row
              title={<Trans>Shows partners on Google</Trans>}
              ours={<Trans>Yes</Trans>}
              theirs={<Trans>Yes</Trans>}
            />
            <Row
              title={<Trans>Tells you when a shop is a partner</Trans>}
              ours={<Trans>Yes</Trans>}
              theirs={<Trans>Yes</Trans>}
            />
            <Row
              title={<Trans>Points and price order on Google products</Trans>}
              ours={<Trans>Yes</Trans>}
            />
            <Row
              title={<Trans>Activating points</Trans>}
              ours={<Trans>In the shop, once you are logged in with SAS</Trans>}
              theirs={<Trans>Through SAS Online Shopping</Trans>}
            />
            <Row
              title={<Trans>Shows whether points are activated</Trans>}
              ours={<Trans>Yes</Trans>}
            />
            <Row
              title={<Trans>Languages</Trans>}
              ours={<Trans>English, Swedish, Norwegian, Danish and Finnish</Trans>}
              theirs={<Trans>English</Trans>}
            />
            <Row
              title={<Trans>Collects data about you</Trans>}
              ours={<Trans>No</Trans>}
              theirs={<Trans>No</Trans>}
            />
            <Row title={<Trans>Open source</Trans>} ours={<Trans>Yes</Trans>} />
            <Row
              title={<Trans>Price</Trans>}
              ours={<Trans>Free</Trans>}
              theirs={<Trans>Free</Trans>}
            />
            <Row
              title={<Trans>Made by</Trans>}
              ours={<Trans>An independent project</Trans>}
              theirs={<Trans>Loyalty Key, for SAS</Trans>}
            />
          </tbody>
        </table>
      </div>
      <p className="page-note">
        <Trans>
          Based on <a href={chromeExtensionUrl}>SAS EuroBonus Finder in the Chrome Web Store</a>,
          version 1.8, December 2026.
        </Trans>
      </p>
    </>
  );
}

interface RowProps {
  title: ReactNode;
  ours: ReactNode;
  /** Left out when the listing says nothing about it. */
  theirs?: ReactNode;
}

function Row({ title, ours, theirs = <Trans>Not mentioned</Trans> }: RowProps) {
  return (
    <tr>
      <th scope="row">{title}</th>
      <td>{ours}</td>
      <td>{theirs}</td>
    </tr>
  );
}
