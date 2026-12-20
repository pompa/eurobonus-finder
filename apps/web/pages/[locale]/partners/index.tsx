import { hasBonus } from '@eb/utils/format';
import { Trans, useLingui } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import type { Props } from './index.server';

export default function PartnersPage({ market, markets, partners, today }: Props) {
  const { locale } = useShared();
  const { t } = useLingui();
  const unit = market === 'fi' ? '€' : 'kr';
  const countries = new Intl.DisplayNames([locale], { type: 'region' });
  const count = partners.length;
  return (
    <main>
      <Hero title={<Trans>EuroBonus partners</Trans>}>
        <p>
          <Trans>
            {count} shops give EuroBonus points in {countries.of(market.toUpperCase())}. The list
            comes from SAS Online Shopping and is updated each night.
          </Trans>
        </p>
      </Hero>

      <nav className="markets" aria-label={t`Country`}>
        {markets.map((other) => (
          <a
            key={other}
            href={`${localePath(locale, '/partners/')}?market=${other}`}
            aria-current={other === market ? 'page' : undefined}
          >
            {countries.of(other.toUpperCase())}
          </a>
        ))}
      </nav>

      <ul className="partners">
        {partners.map((partner) => {
          const points = hasBonus(partner, today) ? partner.bonusPoints : partner.basePoints;
          return (
            <li key={partner.partnerId}>
              <a href={partner.url}>{partner.name}</a>
              <span className={hasBonus(partner, today) ? 'bonus' : undefined}>
                {partner.kind === 'fixed' ? (
                  <Trans>{points} points</Trans>
                ) : (
                  <Trans>
                    {points} points per 100 {unit}
                  </Trans>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
