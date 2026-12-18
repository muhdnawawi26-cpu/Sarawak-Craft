import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DiamondMark, GoldUnderline } from './Decor';

// Left-aligned title with a rule and an optional link, as in the Featured Products row.
export function RowTitle({ title, linkText, linkTo }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <DiamondMark className="h-7 w-7 shrink-0" />
      <h2 className="shrink-0 text-2xl font-bold sm:text-3xl">{title}</h2>
      <span className="hidden h-px flex-1 bg-antique/40 sm:block" />
      {linkTo && (
        <Link
          to={linkTo}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-maroon hover:text-burgundy"
        >
          {linkText}
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

// Centred title with a script kicker and a gold underline.
export default function SectionTitle({ kicker, title, text }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      {kicker && <p className="font-script text-2xl text-bronze">{kicker}</p>}
      <h2 className="text-3xl font-bold text-maroon sm:text-4xl">{title}</h2>
      <GoldUnderline className="mx-auto mt-3 h-3 w-40" />
      {text && <p className="mt-4 text-muted">{text}</p>}
    </div>
  );
}
