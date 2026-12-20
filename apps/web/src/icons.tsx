/** Small line icons, drawn with the text colour. */
const line = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export function DownloadIcon() {
  return (
    <svg {...line}>
      <path d="M12 3v12" />
      <polyline points="7 10 12 15 17 10" />
      <path d="M5 21h14" />
    </svg>
  );
}

export function GlobeIcon() {
  return (
    <svg {...line}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
    </svg>
  );
}

export function ChevronDownIcon() {
  return (
    <svg {...line}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg {...line}>
      <path d="M5 12h14" />
      <polyline points="13 6 19 12 13 18" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg {...line} strokeWidth={3}>
      <polyline points="5 12.5 10 17.5 19 7" />
    </svg>
  );
}

export function ReloadIcon() {
  return (
    <svg {...line} strokeWidth={2.5}>
      <path d="M21 12a9 9 0 1 1-2.6-6.4" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  );
}

export function FlaskIcon() {
  return (
    <svg {...line}>
      <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" />
      <path d="M7.5 15h9" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg {...line}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <polyline points="3.5 6.5 12 13 20.5 6.5" />
    </svg>
  );
}

export function BugIcon() {
  return (
    <svg {...line}>
      <rect x="7" y="8" width="10" height="12" rx="5" />
      <path d="M9 8a3 3 0 0 1 6 0M3 13h4M17 13h4M4 19l3.2-2M20 19l-3.2-2M4 7l3.2 2M20 7l-3.2 2M12 12v8" />
    </svg>
  );
}

export function SafariIcon() {
  return (
    <svg {...line}>
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5" />
    </svg>
  );
}

export function ShieldIcon() {
  return (
    <svg {...line}>
      <path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z" />
      <polyline points="9 12 11.2 14.2 15.5 9.8" />
    </svg>
  );
}

export function SparkIcon() {
  return (
    <svg {...line}>
      <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" />
    </svg>
  );
}

/** A puzzle piece, as Safari marks its Extensions menu. */
export function PuzzleIcon({ label }: { label: string }) {
  return (
    <svg className="puzzle" viewBox="0 0 24 24" role="img" aria-label={label}>
      <path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z" />
    </svg>
  );
}
