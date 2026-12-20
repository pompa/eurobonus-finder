/**
 * App icons for the Downloads page's cards, drawn after Apple's App Store and TestFlight icons:
 * a blue squircle with a white mark.
 */

export function AppStoreIcon() {
  return (
    <svg className="store-icon" viewBox="0 0 60 60" aria-hidden="true">
      <defs>
        <linearGradient id="app-store-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#18bffb" />
          <stop offset="1" stopColor="#2072f3" />
        </linearGradient>
      </defs>
      <rect width="60" height="60" rx="13.5" fill="url(#app-store-fill)" />
      <g fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round">
        <path d="M20.5 41.5l12-21" />
        <path d="M39.5 41.5l-12-21" />
        <path d="M15.5 35h20" />
        <path d="M38.5 35h6" />
        <path d="M17.5 45l-2 3.2" />
      </g>
    </svg>
  );
}

export function TestFlightIcon() {
  return (
    <svg className="store-icon" viewBox="0 0 60 60" aria-hidden="true">
      <defs>
        <linearGradient id="testflight-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3fa9ff" />
          <stop offset="1" stopColor="#0f5fd8" />
        </linearGradient>
      </defs>
      <rect width="60" height="60" rx="13.5" fill="url(#testflight-fill)" />
      <circle
        cx="30"
        cy="31"
        r="15.5"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.35"
        strokeWidth="1.6"
      />
      <g fill="#fff">
        <path d="M30 31c-2.2-4.8-2.6-10.1-1-14.6 1.2-0.4 2.8-0.4 4 0 0.6 4.9-0.6 10.1-3 14.6z" />
        <path
          transform="rotate(120 30 31)"
          d="M30 31c-2.2-4.8-2.6-10.1-1-14.6 1.2-0.4 2.8-0.4 4 0 0.6 4.9-0.6 10.1-3 14.6z"
        />
        <path
          transform="rotate(240 30 31)"
          d="M30 31c-2.2-4.8-2.6-10.1-1-14.6 1.2-0.4 2.8-0.4 4 0 0.6 4.9-0.6 10.1-3 14.6z"
        />
        <circle cx="30" cy="31" r="3.4" />
      </g>
      <circle cx="30" cy="31" r="1.3" fill="#2a86f0" />
    </svg>
  );
}
