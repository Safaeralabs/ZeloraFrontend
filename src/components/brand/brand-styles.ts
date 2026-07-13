import type { CSSProperties } from 'react';

export const VIOLET = '#7c3aed';
export const VIOLET_LIGHT = '#a78bfa';
export const PINK = '#ec4899';
export const GRADIENT = `linear-gradient(135deg, ${VIOLET}, ${PINK})`;

/** Glass card recipe shared across the landing page and auth screens. */
export const GLASS: CSSProperties = {
  background: 'rgba(255,255,255,0.045)',
  border: '1px solid rgba(255,255,255,0.09)',
  backdropFilter: 'blur(12px)',
};

/** Pill input recipe used on dark violet surfaces. */
export const INPUT_DARK: CSSProperties = {
  background: 'rgba(11,7,22,0.5)',
  border: '1px solid rgba(255,255,255,0.14)',
};

/** Full-bleed page background — same radial wash as the landing page. */
export const PAGE_BG =
  'radial-gradient(1100px 700px at 85% -5%, #2c1b6b 0%, transparent 55%), ' +
  'radial-gradient(900px 600px at -10% 30%, #24104f 0%, transparent 50%), ' +
  'radial-gradient(1000px 600px at 50% 115%, #1c0f3e 0%, transparent 60%), #0b0716';

/** Orb-drift keyframes + button shine hover, shared by every dark-violet screen. */
export const BRAND_FX_CSS = `
@media (prefers-reduced-motion: no-preference) {
  @keyframes zl-drift-a {
    0%, 100% { transform: translate(0, 0) scale(1); }
    50%      { transform: translate(60px, -40px) scale(1.15); }
  }
  @keyframes zl-drift-b {
    0%, 100% { transform: translate(0, 0) scale(1.1); }
    50%      { transform: translate(-50px, 50px) scale(0.95); }
  }
  .zl-orb-a { animation: zl-drift-a 18s ease-in-out infinite; }
  .zl-orb-b { animation: zl-drift-b 22s ease-in-out infinite; }
}
.zl-btn { position: relative; overflow: hidden; }
.zl-btn::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 32%, rgba(255,255,255,0.35) 50%, transparent 68%);
  transform: translateX(-130%);
  transition: transform 0.65s ease;
  pointer-events: none;
}
.zl-btn:hover::after { transform: translateX(130%); }
`;
