import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

// `flip` mirrors the photo so the subject sits on the right, away from the text.
export default function PromoBanner({ title, text, buttonText, to, image, flip = false }) {
  return (
    <Link
      to={to}
      className="group relative flex h-full min-h-44 overflow-hidden rounded-2xl border-2 border-gold/60 shadow-lg"
    >
      <div className={`absolute inset-0 ${flip ? '-scale-x-100' : ''}`}>
        <img
          src={image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover object-right transition duration-700 group-hover:scale-105"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-transparent" />
      <div className="relative flex max-w-[16rem] flex-col justify-center p-6">
        <h3 className="font-script text-3xl leading-tight font-bold text-cream">{title}</h3>
        <p className="mt-2 text-sm text-cream/90">{text}</p>
        <span className="btn btn-gold mt-4 self-start px-5 py-2">
          {buttonText} <ArrowRight size={16} />
        </span>
      </div>
    </Link>
  );
}
