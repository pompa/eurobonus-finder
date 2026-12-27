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

export function SearchIcon() {
  return (
    <svg {...line}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20.5 20.5L16 16" />
    </svg>
  );
}

export function TapIcon() {
  return (
    <svg {...line}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="9" />
    </svg>
  );
}

export function DevicesIcon() {
  return (
    <svg {...line}>
      <path d="M11 18H3M20 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8h7" />
      <rect x="14" y="11" width="7" height="10" rx="1.8" />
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

export function MoonIcon() {
  return (
    <svg {...line}>
      <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z" />
    </svg>
  );
}

export function SunIcon() {
  return (
    <svg {...line}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  );
}

// The extension's popup has the same three.
export function GitHubIcon() {
  return (
    <svg {...line} strokeWidth={2}>
      <path d="M10 20.5675C6.57143 21.7248 3.71429 20.5675 2 17" />
      <path d="M10 22V18.7579C10 18.1596 10.1839 17.6396 10.4804 17.1699C10.6838 16.8476 10.5445 16.3904 10.1771 16.2894C7.13394 15.4528 5 14.1077 5 9.64606C5 8.48611 5.38005 7.39556 6.04811 6.4464C6.21437 6.21018 6.29749 6.09208 6.31748 5.9851C6.33746 5.87813 6.30272 5.73852 6.23322 5.45932C5.95038 4.32292 5.96871 3.11619 6.39322 2.02823C6.39322 2.02823 7.27042 1.74242 9.26698 2.98969C9.72282 3.27447 9.95075 3.41686 10.1515 3.44871C10.3522 3.48056 10.6206 3.41384 11.1573 3.28041C11.8913 3.09795 12.6476 3 13.5 3C14.3524 3 15.1087 3.09795 15.8427 3.28041C16.3794 3.41384 16.6478 3.48056 16.8485 3.44871C17.0493 3.41686 17.2772 3.27447 17.733 2.98969C19.7296 1.74242 20.6068 2.02823 20.6068 2.02823C21.0313 3.11619 21.0496 4.32292 20.7668 5.45932C20.6973 5.73852 20.6625 5.87813 20.6825 5.9851C20.7025 6.09207 20.7856 6.21019 20.9519 6.4464C21.6199 7.39556 22 8.48611 22 9.64606C22 14.1077 19.8661 15.4528 16.8229 16.2894C16.4555 16.3904 16.3162 16.8476 16.5196 17.1699C16.8161 17.6396 17 18.1596 17 18.7579V22" />
    </svg>
  );
}

export function XIcon() {
  return (
    <svg {...line} strokeWidth={2}>
      <path d="M3 21L10.5484 13.4516M21 3L13.4516 10.5484M13.4516 10.5484L8 3H3L10.5484 13.4516M13.4516 10.5484L21 21H16L10.5484 13.4516" />
    </svg>
  );
}

export function LinkedInIcon() {
  return (
    <svg {...line} strokeWidth={2}>
      <path d="M7 10V17" />
      <path d="M11 13V17M11 13C11 11.3431 12.3431 10 14 10C15.6569 10 17 11.3431 17 13V17M11 13V10" />
      <path d="M7.125 6.75H7M7.25 6.75C7.25 6.88807 7.13807 7 7 7C6.86193 7 6.75 6.88807 6.75 6.75C6.75 6.61193 6.86193 6.5 7 6.5C7.13807 6.5 7.25 6.61193 7.25 6.75Z" />
      <path d="M3 12C3 7.75736 3 5.63604 4.31802 4.31802C5.63604 3 7.75736 3 12 3C16.2426 3 18.364 3 19.682 4.31802C21 5.63604 21 7.75736 21 12C21 16.2426 21 18.364 19.682 19.682C18.364 21 16.2426 21 12 21C7.75736 21 5.63604 21 4.31802 19.682C3 18.364 3 16.2426 3 12Z" />
    </svg>
  );
}
