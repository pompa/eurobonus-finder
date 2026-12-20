import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  type Environment,
  type Platform,
  detectPlatform,
  iosTooOld,
  samplePlatforms,
} from './platform';

/**
 * What the extension has told this page. Its content script sets, on our host only:
 * - `<html data-ebfinder-version>` as soon as it runs (extensions from this version on);
 * - `<html data-ebfinder-access="all|partial">` once the background script answers.
 */
export type Signal = 'waiting' | 'all' | 'partial' | 'noAnswer' | 'none';

/** What the Verify page shows. */
export const verifyStates = [
  'checking',
  'all',
  'partial',
  'notDetected',
  'noAnswer',
  'iosTooOld',
  'otherBrowser',
  'inApp',
  'otherDevice',
] as const;
export type VerifyState = (typeof verifyStates)[number];

/** No sign of the extension by then: it doesn't run here. */
const notDetectedAfterMs = 6000;
/** The content script runs but its background script hasn't answered by then. A cold start on iOS can take a few seconds. */
const noAnswerAfterMs = 12000;
/** Back on the page after at least this long away (Settings, the Extensions menu): reload to read the new grants. */
const reloadAfterAwayMs = 1500;

// ---------------------------------------------------------------------------
// Overrides from the web inspector's console: `ebVerify.help()`.

interface Overrides {
  state?: VerifyState;
  env?: Environment;
  autoReload: boolean;
  /** Bumped to start the check again. */
  run: number;
}

let overrides: Overrides = { autoReload: true, run: 0 };
const listeners = new Set<() => void>();
const setOverrides = (next: Partial<Overrides>) => {
  overrides = { ...overrides, ...next };
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getOverrides = () => overrides;

function realEnvironment(): Environment {
  const nav = navigator as Navigator & {
    standalone?: boolean;
    userAgentData?: { brands?: { brand: string }[] };
  };
  return {
    userAgent: nav.userAgent,
    maxTouchPoints: nav.maxTouchPoints,
    standalone: nav.standalone,
    brands: nav.userAgentData?.brands?.map(({ brand }) => brand),
  };
}

function readSignal(): 'all' | 'partial' | 'running' | null {
  const { ebfinderAccess, ebfinderVersion } = document.documentElement.dataset;
  if (ebfinderAccess === 'all' || ebfinderAccess === 'partial') return ebfinderAccess;
  if (ebfinderVersion !== undefined) return 'running';
  return null;
}

export function displayedState(platform: Platform | undefined, signal: Signal): VerifyState {
  // The extension's own answer beats any guess from the User-Agent.
  if (signal === 'all' || signal === 'partial') return signal;
  if (!platform) return 'checking';
  if (platform.verdict !== 'supported') return platform.verdict;
  if (signal === 'waiting') return 'checking';
  if (signal === 'noAnswer') return 'noAnswer';
  return iosTooOld(platform) ? 'iosTooOld' : 'notDetected';
}

export interface Verify {
  state: VerifyState;
  /** Unknown until the page runs in the browser. */
  platform?: Platform;
  signal: Signal;
}

export function useVerify(): Verify {
  const debug = useSyncExternalStore(subscribe, getOverrides, getOverrides);
  const [platform, setPlatform] = useState<Platform>();
  const [signal, setSignal] = useState<Signal>('waiting');

  useEffect(() => {
    setPlatform(detectPlatform(debug.env ?? realEnvironment()));
  }, [debug.env]);

  // Listen for the extension. Its answer can come late: Safari can start it after the user allows it.
  useEffect(() => {
    const html = document.documentElement;
    const startedAt = performance.now();
    const evaluate = () => {
      const found = readSignal();
      const elapsed = performance.now() - startedAt;
      if (found === 'all' || found === 'partial') setSignal(found);
      else if (found === 'running') setSignal(elapsed >= noAnswerAfterMs ? 'noAnswer' : 'waiting');
      else setSignal(elapsed >= notDetectedAfterMs ? 'none' : 'waiting');
    };
    evaluate();
    const observer = new MutationObserver(evaluate);
    observer.observe(html, {
      attributes: true,
      attributeFilter: ['data-ebfinder-access', 'data-ebfinder-version'],
    });
    const timers = [notDetectedAfterMs, noAnswerAfterMs].map((ms) => setTimeout(evaluate, ms + 50));
    return () => {
      observer.disconnect();
      for (const timer of timers) clearTimeout(timer);
    };
  }, [debug.run]);

  const signalRef = useRef(signal);
  signalRef.current = signal;
  const platformRef = useRef(platform);
  platformRef.current = platform;

  // The user leaves to change Safari's settings and comes back: the content script must run again
  // to see the new grants, so reload. Safari's back-forward cache can also show the old page as it was.
  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = performance.now();
        return;
      }
      const away = performance.now() - hiddenAt;
      const signal = signalRef.current;
      // Only where the extension can run: elsewhere the signal is always `none`.
      const supported = platformRef.current?.verdict === 'supported';
      const settled = signal === 'none' || signal === 'noAnswer' || signal === 'partial';
      if (
        hiddenAt &&
        away >= reloadAfterAwayMs &&
        supported &&
        settled &&
        getOverrides().autoReload
      ) {
        location.reload();
      }
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setOverrides({ run: getOverrides().run + 1 });
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  const state = debug.state ?? displayedState(platform, signal);

  useEffect(() => installConsole({ state, platform, signal }), [state, platform, signal]);

  return { state, platform, signal };
}

// ---------------------------------------------------------------------------
// `window.ebVerify`: try the page's states and platforms from the web inspector.

type Simulated = 'all' | 'partial' | 'running' | 'none';

let current: Verify = { state: 'checking', signal: 'waiting' };

const help = `ebVerify: try the Verify page's states from the console.

  ebVerify.info()               what the page detected and shows now
  ebVerify.state('partial')     show a state: ${verifyStates.join(', ')}
  ebVerify.state()              back to the detected state
  ebVerify.platform('chrome-ios')  pretend to be another browser: ${Object.keys(samplePlatforms).join(', ')}
  ebVerify.ua('Mozilla/5.0 …', { maxTouchPoints: 5 })  pretend any User-Agent
  ebVerify.platform()           back to this browser
  ebVerify.extension('all')     act as the extension on the page: all, partial, running, none
  ebVerify.restart()            start the check again (with its timeouts)
  ebVerify.autoReload(false)    don't reload when the page comes back from the background
  ebVerify.reset()              undo all of the above`;

function simulateExtension(signal: Simulated) {
  const { dataset } = document.documentElement;
  delete dataset.ebfinderAccess;
  delete dataset.ebfinderVersion;
  if (signal === 'none') return;
  dataset.ebfinderVersion = 'console';
  if (signal !== 'running') dataset.ebfinderAccess = signal;
}

const api = {
  help() {
    console.info(help);
  },
  info() {
    const { state, platform, signal } = current;
    const { dataset } = document.documentElement;
    const info = {
      state,
      forcedState: overrides.state ?? null,
      signal,
      verdict: platform?.verdict,
      device: platform?.device,
      browser: platform?.browser,
      app: platform?.app ?? null,
      safariVersion: platform?.safariVersion ?? null,
      userAgent: (overrides.env ?? realEnvironment()).userAgent,
      pretending: Boolean(overrides.env),
      'data-ebfinder-access': dataset.ebfinderAccess ?? null,
      'data-ebfinder-version': dataset.ebfinderVersion ?? null,
      autoReload: overrides.autoReload,
    };
    console.table(info);
    return info;
  },
  state(state?: VerifyState) {
    if (state !== undefined && !verifyStates.includes(state)) {
      throw new Error(`Unknown state "${state}". One of: ${verifyStates.join(', ')}`);
    }
    setOverrides({ state });
  },
  platform(name?: string) {
    if (name === undefined) return setOverrides({ env: undefined });
    const env = samplePlatforms[name];
    if (!env) {
      throw new Error(
        `Unknown platform "${name}". One of: ${Object.keys(samplePlatforms).join(', ')}`,
      );
    }
    setOverrides({ env });
  },
  ua(userAgent: string, extra: Omit<Environment, 'userAgent'> = {}) {
    setOverrides({ env: { userAgent, ...extra } });
  },
  extension(signal: Simulated) {
    if (!['all', 'partial', 'running', 'none'].includes(signal)) {
      throw new Error(`Unknown signal "${signal}". One of: all, partial, running, none`);
    }
    simulateExtension(signal);
  },
  restart() {
    setOverrides({ run: overrides.run + 1 });
  },
  autoReload(on = true) {
    setOverrides({ autoReload: on });
  },
  reset() {
    if (document.documentElement.dataset.ebfinderVersion === 'console') simulateExtension('none');
    setOverrides({ state: undefined, env: undefined, autoReload: true, run: overrides.run + 1 });
  },
};

declare global {
  interface Window {
    ebVerify?: typeof api;
  }
}

function installConsole(verify: Verify) {
  current = verify;
  if (window.ebVerify) return;
  window.ebVerify = api;
  console.info('Verify page: type ebVerify.help() to try its states.');
}
