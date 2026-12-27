/**
 * Where the Verify page is open, read from the User-Agent. EuroBonus Finder is a Safari Web
 * Extension in an iOS app: it runs in Safari on iPhone, iPad and Mac.
 *
 * The User-Agent is a guess. The extension's own signal on the page always wins over it: the
 * page keeps listening for the extension whatever this says.
 */

export type Device = 'iphone' | 'ipad' | 'mac' | 'android' | 'windows' | 'linux' | 'other';

export type Browser =
  | 'safari'
  | 'chrome'
  | 'edge'
  | 'firefox'
  | 'opera'
  | 'brave'
  | 'duckduckgo'
  | 'samsung'
  | 'google'
  | 'other';

/**
 * - `supported`: Safari on iPhone, iPad or Mac.
 * - `otherBrowser`: iPhone, iPad or Mac, but not Safari. Safari can open the page.
 * - `inApp`: a web view inside another app, or a web app on the Home Screen. Extensions don't run there.
 * - `otherDevice`: not an iPhone, iPad or Mac.
 */
export type Verdict = 'supported' | 'otherBrowser' | 'inApp' | 'otherDevice';

export interface Platform {
  device: Device;
  browser: Browser;
  /** The app around an in-app web view, when its User-Agent names it. */
  app?: string;
  /** Safari's version (`Version/26.2`). From iOS 26, the same as the iOS version. */
  safariVersion?: string;
  verdict: Verdict;
}

export interface Environment {
  userAgent: string;
  /** iPadOS asks for desktop sites with a Mac User-Agent; the touch screen gives it away. */
  maxTouchPoints?: number;
  /** `navigator.standalone`: true in a web app opened from the Home Screen. */
  standalone?: boolean;
  /** Client Hints brands (Chromium only). Brave shows itself only here. */
  brands?: string[];
}

/** The oldest iOS the app installs on: `deploymentTarget` in `EuroBonus Finder/project.yml`. */
export const minimumIos = '26.2';

// Browsers on iOS add their own token to WebKit's User-Agent.
const iosBrowsers: [RegExp, Browser][] = [
  [/\bCriOS\//, 'chrome'],
  [/\bEdgiOS\//, 'edge'],
  [/\bFxiOS\//, 'firefox'],
  [/\b(OPiOS|OPT)\//, 'opera'],
  [/\b(DuckDuckGo|Ddg)\//, 'duckduckgo'],
  [/\bGSA\//, 'google'],
];

// Apps that open links in their own web view.
const inAppTokens: [RegExp, string][] = [
  [/\bFBAN\/Messenger|\bMessengerForiOS\b/, 'Messenger'],
  [/\bFBA[NV]\b|\bFB_IAB\b/, 'Facebook'],
  [/\bInstagram\b/, 'Instagram'],
  [/\bLinkedInApp\b/, 'LinkedIn'],
  [/\bSnapchat\b/, 'Snapchat'],
  [/\bmusical_ly\b|\bBytedanceWebview\b|\bTikTok\b/, 'TikTok'],
  [/\bPinterest\b/, 'Pinterest'],
  [/\bMicroMessenger\b/, 'WeChat'],
  [/\bLine\//, 'LINE'],
  [/\bTwitter\b/, 'X'],
  [/\bSlack\b/, 'Slack'],
  [/\bGmail/, 'Gmail'],
];

const otherBrowsers: [RegExp, Browser][] = [
  [/\bEdg(e|A)?\//, 'edge'],
  [/\b(OPR|Opera)\//, 'opera'],
  [/\bSamsungBrowser\//, 'samsung'],
  [/\bFirefox\//, 'firefox'],
  [/\bDuckDuckGo\//, 'duckduckgo'],
  [/\bChrome\//, 'chrome'],
  [/\bVersion\/[\d.]+.*\bSafari\//, 'safari'],
];

function readDevice(env: Environment): Device {
  const ua = env.userAgent;
  if (/\biPad\b/.test(ua)) return 'ipad';
  if (/\b(iPhone|iPod)\b/.test(ua)) return 'iphone';
  if (/\bAndroid\b/.test(ua)) return 'android';
  if (/\bMacintosh\b/.test(ua)) return (env.maxTouchPoints ?? 0) > 1 ? 'ipad' : 'mac';
  if (/\bWindows\b/.test(ua)) return 'windows';
  if (/\b(Linux|X11|CrOS)\b/.test(ua)) return 'linux';
  return 'other';
}

export function detectPlatform(env: Environment): Platform {
  const ua = env.userAgent;
  const device = readDevice(env);
  const safariVersion = ua.match(/\bVersion\/([\d.]+)/)?.[1];
  const ios = device === 'iphone' || device === 'ipad';

  if (!ios) {
    const brave = env.brands?.some((brand) => /Brave/i.test(brand));
    const browser = brave ? 'brave' : (otherBrowsers.find(([re]) => re.test(ua))?.[1] ?? 'other');
    if (device !== 'mac') return { device, browser, safariVersion, verdict: 'otherDevice' };
    const verdict = browser === 'safari' ? 'supported' : 'otherBrowser';
    return { device, browser, safariVersion, verdict };
  }

  const iosBrowser = iosBrowsers.find(([re]) => re.test(ua))?.[1];
  if (iosBrowser) return { device, browser: iosBrowser, safariVersion, verdict: 'otherBrowser' };

  const app = inAppTokens.find(([re]) => re.test(ua))?.[1];
  // Safari, and Safari View Controller, end with `Safari/…`. A plain WKWebView in an app doesn't.
  const webView = !/\bSafari\//.test(ua);
  if (app || webView || env.standalone) {
    return { device, browser: 'other', app, safariVersion, verdict: 'inApp' };
  }

  return { device, browser: 'safari', safariVersion, verdict: 'supported' };
}

/** True when Safari's version says iOS is older than the app needs. Unknown counts as new enough. */
export function iosTooOld(platform: Platform) {
  // Mac Safari's version doesn't tell the version of macOS.
  if (platform.device === 'mac') return false;
  if (platform.browser !== 'safari' || !platform.safariVersion) return false;
  const [major = 0, minor = 0] = platform.safariVersion.split('.').map(Number);
  const [needMajor = 0, needMinor = 0] = minimumIos.split('.').map(Number);
  return major < needMajor || (major === needMajor && minor < needMinor);
}

/** Example User-Agents for the debug console: `ebVerify.platform('chrome-ios')`. */
export const samplePlatforms: Record<string, Environment> = {
  'safari-iphone': {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
  },
  'safari-ipad': {
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15',
    maxTouchPoints: 5,
  },
  'safari-old-ios': {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
  },
  'chrome-ios': {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
  },
  'firefox-ios': {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/146.0 Mobile/15E148 Safari/605.1.15',
    maxTouchPoints: 5,
  },
  'google-app': {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) GSA/392.0.785937001 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
  },
  instagram: {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 410.0.0.27.71 (iPhone16,2; iOS 18_6; sv_SE; sv; scale=3.00; 1290x2796; 123456789)',
    maxTouchPoints: 5,
  },
  'web-view': {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
    maxTouchPoints: 5,
  },
  'home-screen': {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
    standalone: true,
  },
  'safari-mac': {
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15',
    maxTouchPoints: 0,
  },
  'chrome-mac': {
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    maxTouchPoints: 0,
  },
  'chrome-android': {
    userAgent:
      'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    maxTouchPoints: 5,
  },
  'samsung-android': {
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36',
    maxTouchPoints: 5,
  },
  'edge-windows': {
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
    maxTouchPoints: 0,
  },
  'firefox-linux': {
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0',
    maxTouchPoints: 0,
  },
};
