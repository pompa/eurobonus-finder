import { effectivePoints, hasBonus } from '@eb/utils/format';
import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import type { Props } from './index.server';

export default function PartnersPage({ market: currentMarket, markets, partners, date }: Props) {
  const { locale, language } = useShared();
  const { t } = useLingui();
  const regionNames = new Intl.DisplayNames([language], { type: 'region' });
  const region = regionNames.of(currentMarket.toUpperCase());
  const currency = currentMarket === 'fi' ? '€' : 'kr';
  const count = partners.length;
  return (
    <main>
      <Hero title={<Trans>EuroBonus partners</Trans>}>
        <p>
          <Plural
            value={count}
            one={`# shop gives EuroBonus points in ${region}.`}
            other={`# shops give EuroBonus points in ${region}.`}
          />{' '}
          <Trans>The list comes from SAS Online Shopping and is updated each night.</Trans>
        </p>
      </Hero>

      <nav className="markets" aria-label={t`Region`}>
        {markets.map((market) => (
          <a
            key={market}
            href={`${localePath(locale, '/partners/')}?market=${market}`}
            aria-current={market === currentMarket ? 'page' : undefined}
          >
            {regionNames.of(market.toUpperCase())}
          </a>
        ))}
      </nav>

      <ul className="partners">
        {partners.map((partner) => {
          const points = effectivePoints(partner, date);
          return (
            <li key={partner.partnerId}>
              <a href={partner.url} rel="noopener">
                {partner.name}
              </a>
              <span className={hasBonus(partner, date) ? 'bonus' : undefined}>
                {partner.kind === 'fixed' ? (
                  <Plural value={points} one="# point" other="# points" />
                ) : (
                  <Plural
                    value={points}
                    one={`# point per 100 ${currency}`}
                    other={`# points per 100 ${currency}`}
                  />
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
