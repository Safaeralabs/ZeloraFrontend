import { useId } from 'react';

const VIOLET = '#7c3aed';
const PINK = '#ec4899';

/** The "etiqueta Z" mark — a price tag with a circular eyelet and a Z, gradient violet→pink. */
export function ZeloraMark({ size = 30, className }: { size?: number; className?: string }) {
  const gradientId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor={VIOLET} />
          <stop offset="1" stopColor={PINK} />
        </linearGradient>
      </defs>
      <path
        d="M6 12C6 8.69 8.69 6 12 6H22.5C24.09 6 25.62 6.63 26.74 7.76L40.24 21.26C42.59 23.6 42.59 27.4 40.24 29.74L29.74 40.24C27.4 42.59 23.6 42.59 21.26 40.24L7.76 26.74C6.63 25.62 6 24.09 6 22.5V12Z"
        fill={`url(#${gradientId})`}
      />
      <circle cx="14.5" cy="14.5" r="3" stroke="#fff" strokeWidth="2.6" fill="none" />
      <path d="M21 21.5H30.5L21 31H30.5" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Full Zelora logo lockup — mark + lowercase "zelora" wordmark.
 * White wordmark: intended for the dark violet surfaces used across the app
 * (landing page, sidebar, auth screens).
 */
export function ZeloraLogo({
  size = 30,
  textSize = 17,
  stacked = false,
  className = '',
}: {
  size?: number;
  textSize?: number;
  stacked?: boolean;
  className?: string;
}) {
  return (
    <span className={`flex ${stacked ? 'flex-col gap-3' : 'items-center gap-2.5'} ${className}`}>
      <ZeloraMark size={size} />
      <span className="font-sans font-bold tracking-[-0.02em] text-white" style={{ fontSize: textSize }}>
        zelora
      </span>
    </span>
  );
}
