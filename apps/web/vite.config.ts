import cloudflare from '@cloudflare/oxlint-config/vite-plus';
import { lingui } from '@lingui/vite-plugin';
import { voidReact } from '@void/react/plugin';
import { defineConfig, lazyPlugins } from 'vite-plus';
import { voidPlugin } from 'void';

export default defineConfig({
  lint: {
    options: { typeAware: true, typeCheck: true },
    extends: [cloudflare],
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      '**/dist/**',
      '**/.void/**',
      '**/.wrangler/**',
      '**/.cloudflare/**',
    ],
  },
  fmt: {
    ignorePatterns: ['db/migrations/meta/**'],
    singleQuote: true,
  },
  plugins: lazyPlugins(() => [
    // Lingui runs first: its macros must be expanded before the React Compiler sees the code.
    lingui({ macroTransform: true }),
    voidPlugin(),
    voidReact({ react: { compiler: true } }),
  ]),
});
