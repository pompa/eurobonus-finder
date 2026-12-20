import { Trans, useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';

// APP_URL_SCHEME in EuroBonus Finder/Config/Build.xcconfig.
const APP_URL = 'eurobonusfinder://setup/verify';
const NOT_DETECTED_AFTER_MS = 4000;

type State = 'waiting' | 'notDetected' | 'all' | 'partial';

/**
 * The live status box of the Test page. The extension's content script sets
 * `<html data-ebfinder-access="all|partial">` when Safari lets it run here.
 */
export function ExtensionStatus() {
  const { t } = useLingui();
  const [state, setState] = useState<State>('waiting');

  useEffect(() => {
    const html = document.documentElement;
    const read = () => {
      const access = html.dataset.ebfinderAccess;
      if (access === 'all' || access === 'partial') setState(access);
    };
    read();
    // Safari can start the extension on this page after the user allows it.
    const observer = new MutationObserver(read);
    observer.observe(html, { attributes: true, attributeFilter: ['data-ebfinder-access'] });
    const timeout = setTimeout(
      () => setState((current) => (current === 'waiting' ? 'notDetected' : current)),
      NOT_DETECTED_AFTER_MS,
    );
    return () => {
      observer.disconnect();
      clearTimeout(timeout);
    };
  }, []);

  return (
    <section className="status" role="status" data-state={state}>
      <p>
        {state === 'waiting' && <Trans>Waiting for the extension…</Trans>}
        {state === 'notDetected' && (
          <Trans>The extension isn't running here yet. Follow the steps below, then reload.</Trans>
        )}
        {state === 'all' && <Trans>It works! EuroBonus Finder is allowed on every website.</Trans>}
        {state === 'partial' && (
          <Trans>
            Almost there: the extension runs here, but not on every website yet. See below.
          </Trans>
        )}
      </p>
      <div className="corner">
        {state === 'waiting' ? (
          <span className="spinner" aria-hidden="true" />
        ) : (
          <button
            className="reload"
            type="button"
            aria-label={t`Reload`}
            onClick={() => location.reload()}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.6-6.4" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </button>
        )}
      </div>
      {state !== 'waiting' && (
        <a className="back" href={APP_URL}>
          <Trans>Back to the app</Trans>
        </a>
      )}
    </section>
  );
}
