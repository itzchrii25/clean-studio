interface CleanLogoProps {
  size?: number;
  className?: string;
  glowPulse?: boolean;
}

export function CleanLogo({
  size = 48,
  className = '',
  glowPulse = false,
}: CleanLogoProps) {
  const gradId = `cs-ios-grad-${size}`;
  const glowId = `cs-ios-glow-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${glowPulse ? 'animate-logo-glow' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#65EACB" />
          <stop offset="52%" stopColor="#61E0DF" />
          <stop offset="100%" stopColor="#70CFFF" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#65EACB" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#65EACB" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="18"
        fill="#0F141B"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />
      <circle cx="32" cy="32" r="24" fill={`url(#${glowId})`} />

      <path
        d="M46.2 20.5C43 16.4 37.9 14 32 14C22.059 14 14 22.059 14 32C14 41.941 22.059 50 32 50C39.2 50 45.4 45.7 48.3 39.5"
        stroke={`url(#${gradId})`}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="32"
        r="7.4"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeOpacity="0.95"
      />
      <circle cx="48.5" cy="27.4" r="2.7" fill="#70CFFF" />
    </svg>
  );
}
