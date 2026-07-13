import { VIOLET, PINK } from './brand-styles';

/** Dot grid + drifting violet/pink orbs — the landing page's ambient background, reused. */
export function BrandBackground() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="zl-orb-a absolute -top-32 right-[8%] h-[420px] w-[420px] rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${VIOLET}40, transparent 65%)` }}
        />
        <div
          className="zl-orb-b absolute left-[-6%] top-[42%] h-[380px] w-[380px] rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${PINK}26, transparent 65%)` }}
        />
      </div>
    </>
  );
}
