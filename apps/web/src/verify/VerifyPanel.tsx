import { Trans, useLingui } from '@lingui/react/macro';
import { useState, type ReactNode } from 'react';
import { Button, LinkButton } from '../ui';
import { CheckIcon, PuzzleIcon as Puzzle, ReloadIcon } from '../icons';
import type { Browser, Device, Platform } from './platform';
import { minimumIos } from './platform';
import { type VerifyState, useVerify } from './useVerify';

// APP_URL_SCHEME in EuroBonus Finder/Config/Build.xcconfig.
const appUrl = 'eurobonusfinder://setup/verify';

const browserNames: Record<Browser, string> = {
  safari: 'Safari',
  chrome: 'Chrome',
  edge: 'Edge',
  firefox: 'Firefox',
  opera: 'Opera',
  brave: 'Brave',
  duckduckgo: 'DuckDuckGo',
  samsung: 'Samsung Internet',
  google: 'Google',
  other: '',
};

/** The live status of the Verify page, in the look of the extension's coach card. */
export function VerifyPanel() {
  const { state, platform } = useVerify();
  return (
    <>
      <section className="coach-card status-card" role="status" data-state={state}>
        <div className="status-head">
          <StatusMark state={state} />
          {platform && <PlatformChip platform={platform} />}
        </div>
        <Message state={state} platform={platform} />
        <Actions state={state} platform={platform} />
      </section>
      {(state === 'notDetected' || state === 'partial') &&
        (platform?.device === 'mac' ? <MacSteps state={state} /> : <Steps state={state} />)}
    </>
  );
}

function StatusMark({ state }: { state: VerifyState }) {
  if (state === 'checking') return <span className="status-mark spinner" aria-hidden="true" />;
  const tone =
    state === 'all'
      ? 'success'
      : state === 'otherDevice' || state === 'otherBrowser' || state === 'inApp'
        ? 'destructive'
        : 'warning';
  return (
    <span className="status-mark" data-tone={tone} aria-hidden="true">
      {tone === 'success' ? <CheckIcon /> : <span>!</span>}
    </span>
  );
}

function PlatformChip({ platform }: { platform: Platform }) {
  const { t } = useLingui();
  const deviceNames: Record<Device, string> = {
    iphone: 'iPhone',
    ipad: 'iPad',
    mac: 'Mac',
    android: 'Android',
    windows: 'Windows',
    linux: 'Linux',
    other: t`this device`,
  };
  const browser = platform.app ?? (browserNames[platform.browser] || t`a browser`);
  const device = deviceNames[platform.device];
  return (
    <span className="status-chip">
      <Trans>
        {browser} on {device}
      </Trans>
    </span>
  );
}

function Message({ state, platform }: { state: VerifyState; platform?: Platform }) {
  const { t } = useLingui();
  const browser = (platform && browserNames[platform.browser]) || t`another browser`;
  const app = platform?.app;
  const content: Record<VerifyState, { title: ReactNode; body: ReactNode }> = {
    checking: {
      title: <Trans>Checking Safari…</Trans>,
      body: <Trans>Looking for EuroBonus Finder on this page. This takes a few seconds.</Trans>,
    },
    all: {
      title: <Trans>It works!</Trans>,
      body: (
        <Trans>EuroBonus Finder is allowed on every website. You can go back to the app.</Trans>
      ),
    },
    partial: {
      title: <Trans>Almost there</Trans>,
      body: (
        <Trans>
          The extension runs on this page, but not on every website yet. Allow it on every website,
          then come back here.
        </Trans>
      ),
    },
    notDetected: {
      title: <Trans>The extension isn't running</Trans>,
      body: (
        <Trans>
          Safari hasn't started EuroBonus Finder on this page. Turn it on with the steps below, then
          come back here.
        </Trans>
      ),
    },
    noAnswer: {
      title: <Trans>The extension doesn't answer</Trans>,
      body: (
        <Trans>
          EuroBonus Finder started on this page but didn't finish its check. Reload the page. If
          that doesn't help, close Safari and open this page again.
        </Trans>
      ),
    },
    iosTooOld: {
      title: <Trans>Update iOS</Trans>,
      body: (
        <Trans>
          EuroBonus Finder needs iOS {minimumIos} or later. Update in Settings › General › Software
          Update, then open this page again.
        </Trans>
      ),
    },
    otherBrowser: {
      title: <Trans>Open this page in Safari</Trans>,
      body: (
        <Trans>
          You're using {browser}. EuroBonus Finder is a Safari extension and only runs in Safari.
          Open this page in Safari to check it.
        </Trans>
      ),
    },
    inApp: {
      title: <Trans>Open this page in Safari</Trans>,
      body: app ? (
        <Trans>
          This page is open inside {app}, where extensions don't run. Open it in Safari: look for{' '}
          <strong>Open in Safari</strong> in the app's menu, or copy the link.
        </Trans>
      ) : (
        <Trans>
          This page is open inside another app, where extensions don't run. Open it in Safari: look
          for <strong>Open in Safari</strong> in the app's menu, or copy the link.
        </Trans>
      ),
    },
    otherDevice: {
      title: <Trans>Use Safari on iPhone, iPad or Mac</Trans>,
      body: (
        <Trans>
          EuroBonus Finder is a Safari extension for iPhone, iPad and Mac. It can't run on this
          device. Open this page in Safari on your iPhone, iPad or Mac to check it.
        </Trans>
      ),
    },
  };
  const { title, body } = content[state];
  return (
    <>
      <h2 className="coach-title">{title}</h2>
      <p>{body}</p>
    </>
  );
}

function Actions({ state, platform }: { state: VerifyState; platform?: Platform }) {
  const { t } = useLingui();
  const reload = (
    <Button variant="secondary" onClick={() => location.reload()}>
      <ReloadIcon />
      {t`Reload`}
    </Button>
  );
  const back = (
    <LinkButton variant="primary" href={appUrl}>
      <Trans>Back to the app</Trans>
    </LinkButton>
  );
  switch (state) {
    case 'checking':
      return null;
    case 'all':
      return <div className="coach-footer">{back}</div>;
    case 'partial':
    case 'notDetected':
    case 'noAnswer':
      return (
        <div className="coach-footer">
          {reload}
          {back}
        </div>
      );
    case 'iosTooOld':
      return <div className="coach-footer">{reload}</div>;
    case 'otherBrowser':
    case 'inApp':
      return (
        <div className="coach-footer">
          {/* Opens Safari from another browser on iOS 17 and later. macOS doesn't have it. */}
          {platform?.device !== 'mac' && (
            <LinkButton variant="primary" href={`x-safari-${location.href}`}>
              <Trans>Open in Safari</Trans>
            </LinkButton>
          )}
          <CopyLink />
        </div>
      );
    case 'otherDevice':
      return (
        <div className="coach-footer">
          <CopyLink />
        </div>
      );
  }
}

function CopyLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    // Without the app's `utm_` tags: a shared link is not a visit from the app.
    const link = location.origin + location.pathname;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt('', link);
    }
  };
  return (
    <Button variant="secondary" onClick={copy}>
      {copied ? <Trans>Copied</Trans> : <Trans>Copy link</Trans>}
    </Button>
  );
}

/** Mac Safari's own labels, as in the app's troubleshooting steps. */
function MacSteps({ state }: { state: 'notDetected' | 'partial' }) {
  return (
    <section className="card status-steps">
      <ol>
        <li>
          {state === 'notDetected' ? (
            <Trans>
              Open <strong>Safari › Settings › Extensions</strong> and turn on{' '}
              <strong>EuroBonus Finder</strong>.
            </Trans>
          ) : (
            <Trans>
              Open <strong>Safari › Settings › Extensions</strong> and select{' '}
              <strong>EuroBonus Finder</strong>.
            </Trans>
          )}
        </li>
        <li>
          <Trans>
            Click <strong>Edit Websites…</strong>, then set{' '}
            <strong>When visiting other websites</strong> to <strong>Allow</strong>.
          </Trans>
        </li>
        <li>
          <Trans>Come back here. The page checks again by itself.</Trans>
        </li>
      </ol>
    </section>
  );
}

function Steps({ state }: { state: 'notDetected' | 'partial' }) {
  const { t } = useLingui();
  const puzzle = <Puzzle label={t`Extensions`} />;
  return (
    <section className="card status-steps">
      <ol>
        {state === 'notDetected' && (
          <li>
            <Trans>
              Tap {puzzle} in Safari's address bar and turn on <strong>EuroBonus Finder</strong>.
            </Trans>
          </li>
        )}
        <li>
          <Trans>
            Tap {puzzle}, then <strong>EuroBonus Finder</strong>, and choose{' '}
            <strong>Always Allow on Every Website</strong>.
          </Trans>
        </li>
        <li>
          <Trans>
            Or open <strong>Settings › Apps › Safari › Extensions › EuroBonus Finder</strong> and
            set <strong>Other Websites</strong> to <strong>Allow</strong>.
          </Trans>
        </li>
        <li>
          <Trans>Come back here. The page checks again by itself.</Trans>
        </li>
      </ol>
    </section>
  );
}
