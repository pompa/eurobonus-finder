import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../src/Hero';
import { localePath } from '../src/i18n';

export default function NotFound() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title={<Trans>Page not found</Trans>}>
        <p>
          <a href={localePath(locale, '/')}>
            <Trans>Go to the start page</Trans>
          </a>
        </p>
      </Hero>
    </main>
  );
}
