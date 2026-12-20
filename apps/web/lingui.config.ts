import { defineConfig } from '@lingui/cli';
import { languages, sourceLocale } from './src/i18n';

export default defineConfig({
  sourceLocale,
  // Only the languages with a translation have a catalog.
  locales: [...languages],
  fallbackLocales: { default: sourceLocale },
  catalogs: [
    {
      path: '<rootDir>/src/locales/{locale}/messages',
      include: ['pages', 'src'],
    },
  ],
});
