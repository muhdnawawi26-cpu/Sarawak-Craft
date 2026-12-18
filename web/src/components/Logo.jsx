import { Link } from 'react-router-dom';

// `large` is the tall header logo: bigger hornbill and a two-line name on desktop. `compact` shrinks it on scroll.
export default function Logo({ light = false, large = false, compact = false }) {
  const imageSize = large && !compact ? 'h-10 w-10 sm:h-14 sm:w-14 lg:h-24 lg:w-24' : 'h-10 w-10 sm:h-14 sm:w-14';
  const nameSize = large && !compact ? 'text-lg sm:text-2xl lg:text-4xl lg:leading-[0.95]' : 'text-lg sm:text-2xl';
  const stacked = large && !compact;

  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Sarawak Craft home">
      <img
        src="/photos/hornbill-head.jpg"
        alt=""
        className={`${imageSize} shrink-0 rounded-full border-2 border-gold object-cover object-[60%_45%] shadow-md transition-all duration-300`}
      />
      <span className="leading-none">
        <span
          className={`block font-display font-bold transition-all duration-300 ${nameSize} ${light ? 'text-cream' : 'text-ink'}`}
        >
          Sarawak{stacked ? <br className="hidden lg:block" /> : null} Craft
        </span>
        <span className={`mt-1 block text-xs tracking-wide whitespace-nowrap ${light ? 'text-gold' : 'text-muted'}`}>
          Handmade • Local • Unique
        </span>
      </span>
    </Link>
  );
}
