import type { Language } from './i18n';

/** Addresses outside this website, in one place. */
export const appStoreUrl = 'https://link.pompa.se/eb-finder';
export const testFlightUrl = 'https://link.pompa.se/eb-testflight';
export const testFlightAppUrl = 'https://apps.apple.com/app/testflight/id899247664';
export const chromeExtensionUrl =
  'https://chromewebstore.google.com/detail/sas-eurobonus-finder/mkodkaejnhpkbmlgdbnimeaakobcoegn';
export const repositoryUrl = 'https://github.com/pompa/eurobonus-finder';
export const newIssueUrl = `${repositoryUrl}/issues/new`;
export const gitHubUrl = 'https://link.pompa.se/gh';
export const xUrl = 'https://link.pompa.se/x';
export const linkedInUrl = 'https://link.pompa.se/ln';
export const supportEmail = 'support@pompa.se';
export const supportMailto = 'mailto:support+ebfinder@pompa.se';

// Apple's "Get extensions to customize Safari on iPhone" exists in these languages.
export const appleExtensionsGuide: Record<Language, string> = {
  en: 'https://support.apple.com/en-us/102343',
  sv: 'https://support.apple.com/sv-se/102343',
  nb: 'https://support.apple.com/no-no/102343',
  da: 'https://support.apple.com/da-dk/102343',
  fi: 'https://support.apple.com/fi-fi/102343',
};
