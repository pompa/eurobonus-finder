import { Trans, useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';
import { Button, LinkButton } from './ui';
import { CheckIcon, ReloadIcon } from './icons';

// APP_URL_SCHEME in EuroBonus Finder/Config/Build.xcconfig.
const appUrl = 'eurobonusfinder://setup/verify';
const notDetectedAfterMs = 4000;

type Status = 'waiting' | 'notDetected' | 'all' | 'partial';

/**
 * The live status card of the Test page. The extension's content script sets
 * `<html data-ebfinder-access="all|partial">` when Safari lets it run here.
 */
export function ExtensionStatus() {
  const { t } = useLingui();
  const [status, setStatus] = useState<Status>('waiting');

  useEffect(() => {
    const html = document.documentElement;
    const readAccess = () => {
      const access = html.dataset.ebfinderAccess;
      if (access === 'all' || access === 'partial') setStatus(access);
    };
    readAccess();
    // Safari can start the extension on this page after the user allows it.
    const observer = new MutationObserver(readAccess);
    observer.observe(html, { attributes: true, attributeFilter: ['data-ebfinder-access'] });
    const timeout = setTimeout(
      () => setStatus((current) => (current === 'waiting' ? 'notDetected' : current)),
      notDetectedAfterMs,
    );
    return () => {
      observer.disconnect();
      clearTimeout(timeout);
    };
  }, []);

  return (
    <section className="coach-card status-card" role="status" data-state={status}>
      <div className="status-head">
        {status === 'waiting' ? (
          <span className="status-mark spinner" aria-hidden="true" />
        ) : (
          <span
            className="status-mark"
            data-tone={status === 'all' ? 'success' : 'warning'}
            aria-hidden="true"
          >
            {status === 'all' ? <CheckIcon /> : <span>!</span>}
          </span>
        )}
      </div>
      <h2 className="coach-title">
        {status === 'waiting' && <Trans>Waiting for the extension…</Trans>}
        {status === 'notDetected' && <Trans>The extension isn't running</Trans>}
        {status === 'all' && <Trans>It works!</Trans>}
        {status === 'partial' && <Trans>Almost there</Trans>}
      </h2>
      <p>
        {status === 'waiting' && (
          <Trans>Looking for EuroBonus Finder on this page. This takes a few seconds.</Trans>
        )}
        {status === 'notDetected' && (
          <Trans>The extension isn't running here yet. Follow the steps below, then reload.</Trans>
        )}
        {status === 'all' && <Trans>It works! EuroBonus Finder is allowed on every website.</Trans>}
        {status === 'partial' && (
          <Trans>
            Almost there: the extension runs here, but not on every website yet. See below.
          </Trans>
        )}
      </p>
      {status !== 'waiting' && (
        <div className="coach-footer">
          {status !== 'all' && (
            <Button variant="secondary" onClick={() => location.reload()}>
              <ReloadIcon />
              {t`Reload`}
            </Button>
          )}
          <LinkButton variant="primary" href={appUrl}>
            <Trans>Back to the app</Trans>
          </LinkButton>
        </div>
      )}
    </section>
  );
}
