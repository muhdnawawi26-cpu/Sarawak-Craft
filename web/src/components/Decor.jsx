import { BAND, CORNER_SVG, DIAMOND_SVG, THIN_BAND } from '../data/motifs';

// Corner piece with a stepped diamond medallion. `className` sets the size and position.
export function CornerMotif({ className = '', flip = false }) {
  return (
    <img
      src={CORNER_SVG}
      alt=""
      aria-hidden="true"
      className={`pointer-events-none object-contain object-left-top [image-rendering:pixelated] ${flip ? '-scale-x-100' : ''} ${className}`}
    />
  );
}

// Full-width border. The thin version is the dogtooth edge on its own.
export function PatternStrip({ thin = false }) {
  const band = thin ? THIN_BAND : BAND;
  return (
    <div
      aria-hidden="true"
      style={{
        height: band.height,
        backgroundImage: band.image,
        backgroundSize: `${band.tile}px ${band.height}px`,
        backgroundRepeat: 'repeat-x',
      }}
    />
  );
}

// Small stepped diamond used beside section titles.
export function DiamondMark({ className = '' }) {
  return <img src={DIAMOND_SVG} alt="" aria-hidden="true" className={`[image-rendering:pixelated] ${className}`} />;
}

export function GoldUnderline({ className = '' }) {
  return (
    <svg viewBox="0 0 300 16" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M4 11C80 3 200 2 296 8" fill="none" stroke="#D9A441" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
