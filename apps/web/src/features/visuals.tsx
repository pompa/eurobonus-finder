import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import type { ReactNode } from 'react';
import { CheckIcon, ShieldIcon } from '../icons';

/**
 * The pictures beside the features: small copies of what the extension draws in Safari
 * (`EuroBonus Finder/Extension/Resources/content.js` and `styles.css`), on made-up pages. They
 * are decoration: the text beside them says the same, so each picture is hidden from screen readers.
 */

/** The extension's EB mark (`EB_MARK`). */
function EbMark() {
  return (
    <svg className="eb-mark" viewBox="0 0 24 24">
      <path
        fillRule="evenodd"
        d="M13.1001 16.2001V7.40015H15.9222C16.4548 7.40015 16.8975 7.50072 17.25 7.70186C17.6054 7.89881 17.8703 8.1691 18.0448 8.51272C18.2235 8.85718 18.3126 9.24689 18.3119 9.68186C18.3119 10.0406 18.2543 10.3469 18.1391 10.6008C18.0233 10.8523 17.8685 11.0576 17.675 11.2168C17.4764 11.375 17.2557 11.4899 17.0232 11.5563V11.6417C17.2846 11.6585 17.5354 11.7541 17.7756 11.9284C18.0187 12.1002 18.2165 12.3441 18.3691 12.66C18.5231 12.9743 18.6001 13.3552 18.6001 13.8028C18.6001 14.2579 18.5075 14.6673 18.3224 15.031C18.1381 15.3914 17.8597 15.6763 17.4874 15.8859C17.1158 16.0954 16.6481 16.2001 16.0843 16.2001H13.1001ZM14.4354 14.8676H15.8713C16.3566 14.8676 16.706 14.7574 16.9194 14.5369C17.0239 14.4315 17.1072 14.2997 17.1633 14.1511C17.2194 14.0026 17.2469 13.841 17.2436 13.6783C17.2465 13.4284 17.1894 13.1826 17.0791 12.9696C16.9688 12.7566 16.8098 12.5852 16.6205 12.4752C16.3989 12.3461 16.1542 12.2827 15.9073 12.2904H14.4354V14.8676ZM14.4354 11.1427H15.7568C15.9872 11.1427 16.1945 11.0924 16.3789 10.9918C16.5603 10.9001 16.7143 10.7459 16.8209 10.549C16.9275 10.3522 16.9817 10.1219 16.9766 9.88803C16.9805 9.73009 16.9556 9.57301 16.9034 9.42761C16.8513 9.2822 16.7732 9.15193 16.6746 9.04575C16.4753 8.82533 16.1786 8.71512 15.7844 8.71512H14.4354V11.1427Z"
      />
      <path
        fillRule="evenodd"
        d="M5.3999 7.40015V16.2001H10.8999V14.8638H6.92231V12.4627H10.5833V11.1251H6.92231V8.73649H10.8661V7.40015H5.3999Z"
      />
      <path
        fillRule="evenodd"
        d="M3.42 3H20.58C21.2218 3 21.8374 3.25496 22.2912 3.7088C22.745 4.16264 23 4.77818 23 5.42V18.18C23 18.8218 22.745 19.4374 22.2912 19.8912C21.8374 20.345 21.2218 20.6 20.58 20.6H3.42C2.77818 20.6 2.16264 20.345 1.7088 19.8912C1.25496 19.4374 1 18.8218 1 18.18V5.42C1 4.77818 1.25496 4.16264 1.7088 3.7088C2.16264 3.25496 2.77818 3 3.42 3ZM3.42 4.65C3.21578 4.65 3.01993 4.73112 2.87553 4.87553C2.73112 5.01993 2.65 5.21578 2.65 5.42V18.18C2.65 18.3842 2.73112 18.5801 2.87553 18.7245C3.01993 18.8689 3.21578 18.95 3.42 18.95H20.58C20.7842 18.95 20.9801 18.8689 21.1245 18.7245C21.2689 18.5801 21.35 18.3842 21.35 18.18V5.42C21.35 5.21578 21.2689 5.01993 21.1245 4.87553C20.9801 4.73112 20.7842 4.65 20.58 4.65H3.42Z"
      />
    </svg>
  );
}

/** A grey line that stands for text. `width` is a percentage. */
function Line({ width, strong }: { width: number; strong?: boolean }) {
  return <span className="v-line" data-strong={strong} style={{ width: `${width}%` }} />;
}

/** A page in Safari, cut off by the picture's edge. */
function Phone({ banner, children }: { banner?: boolean; children: ReactNode }) {
  return (
    <div className="v-phone" data-banner={banner}>
      {children}
    </div>
  );
}

export function GoogleVisual() {
  return (
    <div className="v-page">
      <div className="v-search">
        <span className="v-glass" />
        <Line width={34} />
      </div>
      <Result />
      <Result partner />
      <Result />
    </div>
  );
}

function Result({ partner }: { partner?: boolean }) {
  return (
    <div className="v-result">
      <span className="v-logo" data-partner={partner}>
        {partner && <b>EB</b>}
      </span>
      <span className="v-lines">
        <Line width={partner ? 38 : 30} />
        <Line width={partner ? 74 : 62} strong />
      </span>
    </div>
  );
}

// The points follow from the price: 40 per 100 kr, or 400 per 100 €.
const products = [
  { rank: '★ 1', kr: '749 kr', euro: '74,90 €', points: 300, shape: 'shoe' },
  { rank: '2', kr: '799 kr', euro: '79,90 €', shape: 'bag' },
  { rank: '3', kr: '849 kr', euro: '84,90 €', points: 340, shape: 'watch' },
] as const;

export function ProductsVisual() {
  const { locale } = useShared();
  return (
    <div className="v-page">
      <div className="v-row">
        <Line width={26} strong />
        <span className="v-sort">
          <Trans>Sort</Trans>
        </span>
      </div>
      <div className="v-cards">
        {products.map((product) => (
          <div key={product.rank} className="v-card" data-partner={'points' in product}>
            <span className="v-rank">{product.rank}</span>
            <ProductShape shape={product.shape} />
            <strong>{locale === 'fi' ? product.euro : product.kr}</strong>
            <Line width={60} />
            {'points' in product && (
              <span className="v-chip">
                <EbMark />
                {product.points} p
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ProductShape({ shape }: { shape: 'shoe' | 'bag' | 'watch' }) {
  return (
    <svg className="v-product" viewBox="0 0 64 48">
      {shape === 'shoe' && <path d="M6 14c4 4 9 4 13 0l17 12c5 3 11 3 17 5 4 1 5 4 5 8H6z" />}
      {shape === 'bag' && (
        <>
          <path d="M14 18h36l3 24H11z" />
          <path className="v-stroke" d="M24 22v-6a8 8 0 0 1 16 0v6" />
        </>
      )}
      {shape === 'watch' && (
        <>
          <path d="M25 4h14l2 9H23zM23 35h18l-2 9H25z" />
          <circle cx="32" cy="24" r="13" />
          <path className="v-hands" d="M32 17v7l5 3" />
        </>
      )}
    </svg>
  );
}

export function ActivateVisual() {
  return (
    <Phone>
      <ShopPage />
      <span className="v-pill">
        <EbMark />
        <Trans>Activate</Trans>
      </span>
    </Phone>
  );
}

function ShopPage() {
  return (
    <>
      <div className="v-row">
        <Line width={32} strong />
        <span className="v-cart" />
      </div>
      <div className="v-hero">
        <ProductShape shape="shoe" />
      </div>
      <Line width={70} strong />
      <Line width={92} />
      <Line width={84} />
      <Line width={48} />
    </>
  );
}

export function TrackingVisual() {
  return (
    <Phone banner>
      <div className="v-enabled">
        <EbMark />
        <Trans>EuroBonus is enabled</Trans>
        <b>
          <Trans>Open</Trans>
        </b>
      </div>
      <Line width={46} strong />
      <Line width={90} />
      <Line width={72} />
    </Phone>
  );
}

export function MacVisual() {
  const { locale } = useShared();
  return (
    <div className="v-window">
      <div className="v-toolbar">
        <i />
        <i />
        <i />
        <span className="v-address" />
      </div>
      <div className="v-banner">
        <EbMark />
        <span>
          <strong>
            <Trans>This shop is a EuroBonus partner</Trans>
          </strong>{' '}
          {locale === 'fi' ? (
            <Trans>Earn 400 points per 100 €</Trans>
          ) : (
            <Trans>Earn 40 points per 100 kr</Trans>
          )}
        </span>
        <b>
          <Trans>Activate</Trans>
        </b>
      </div>
      <div className="v-window-page">
        <Line width={40} strong />
        <Line width={86} />
        <Line width={64} />
      </div>
    </div>
  );
}

export function CookiesVisual() {
  return (
    <div className="v-stack">
      <svg className="v-cookie" viewBox="0 0 64 64">
        <path d="M32 6a26 26 0 1 0 26 26 8 8 0 0 1-9-8 9 9 0 0 1-10-9 8 8 0 0 1-7-9z" />
        <g>
          <circle cx="23" cy="25" r="3.5" />
          <circle cx="37" cy="33" r="3" />
          <circle cx="25" cy="42" r="3" />
          <circle cx="42" cy="45" r="3.5" />
        </g>
      </svg>
      <span className="v-pill">
        <EbMark />
        <Trans>Accept cookies</Trans>
      </span>
    </div>
  );
}

export function LoginVisual() {
  return (
    <div className="v-flow">
      <span className="v-pill">
        <EbMark />
        <Trans>Log in</Trans>
      </span>
      <svg className="v-arrow" viewBox="0 0 24 40">
        <path d="M12 3v32M5 28l7 7 7-7" />
      </svg>
      <span className="v-pill">
        <CheckIcon />
        <Trans>Activated</Trans>
      </span>
    </div>
  );
}

export function TutorialVisual() {
  return (
    <div className="v-coach">
      <img src="/icon-64.png" width="32" height="32" alt="" />
      <Line width={64} strong />
      <Line width={92} />
      <span className="v-dots">
        <i />
        <i data-active />
        <i />
        <i />
      </span>
    </div>
  );
}

/** Nordic crosses: field, cross and the cross's inner line. */
const flags = [
  { market: 'se', field: '#006aa7', cross: '#fecc02' },
  { market: 'no', field: '#ba0c2f', cross: '#fff', inner: '#00205b' },
  { market: 'dk', field: '#c8102e', cross: '#fff' },
  { market: 'fi', field: '#fff', cross: '#002f6c' },
];

export function RegionsVisual() {
  return (
    <div className="v-flags">
      {flags.map(({ market, field, cross, inner }) => (
        <svg key={market} viewBox="0 0 32 22">
          <path fill={field} d="M0 0h32v22H0z" />
          <path stroke={cross} strokeWidth={inner ? 6 : 4.5} d="M11 0v22M0 11h32" />
          {inner && <path stroke={inner} strokeWidth="3" d="M11 0v22M0 11h32" />}
        </svg>
      ))}
    </div>
  );
}

export function DevicesVisual() {
  return (
    <svg className="v-devices" viewBox="0 0 220 120">
      <rect x="30" y="8" width="136" height="88" rx="8" />
      <path d="M12 96h172l-7 11H19z" />
      <rect x="138" y="38" width="50" height="70" rx="7" />
      <rect x="176" y="58" width="30" height="56" rx="7" />
      <g className="v-devices-eb">
        <rect x="86" y="42" width="24" height="24" rx="6" />
        <rect x="155" y="64" width="16" height="16" rx="4" />
        <rect x="185" y="80" width="12" height="12" rx="3" />
      </g>
    </svg>
  );
}

export function PrivacyVisual() {
  return (
    <div className="v-shield">
      <ShieldIcon />
    </div>
  );
}
