import { defineConfig } from 'vite-plus';

const ignorePatterns = [
  'EuroBonus Finder/**',
  'workers/**',
  'docs/**',
  'fastlane/**',
  '**/.void/**',
  '**/dist/**',
  // Feed v0 tooling and the root documents keep their own style.
  'scripts/**',
  '/*.md',
];

export default defineConfig({
  defaultPackage: './apps/web',
  lint: {
    ignorePatterns,
    options: { typeAware: true, typeCheck: true },
  },
  // Single quotes, as in the Void guides.
  fmt: { ignorePatterns, singleQuote: true },
});
