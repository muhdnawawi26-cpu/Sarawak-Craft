import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { CornerMotif } from './Decor';

// Banner at the top of inner pages, with breadcrumbs: [{ label, to }]; the last crumb has no link.
// Without a title it shows only the breadcrumbs.
export default function PageHeader({ title, text, crumbs = [] }) {
  return (
    <section className="bg-lattice relative overflow-hidden border-b border-beige bg-ivory">
      {title && <CornerMotif flip className="absolute top-0 right-0 hidden h-24 w-34 2xl:block" />}
      <div className={`container-page relative ${title ? 'py-10 sm:py-12' : 'py-4'}`}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted">
          <Link to="/" className="hover:text-maroon">
            Home
          </Link>
          {crumbs.map((crumb) => (
            <span key={crumb.label} className="flex items-center gap-1">
              <ChevronRight size={12} />
              {crumb.to ? (
                <Link to={crumb.to} className="hover:text-maroon">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-cocoa">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        {title && <h1 className="mt-3 max-w-3xl text-3xl font-bold text-maroon sm:text-4xl">{title}</h1>}
        {text && <p className="mt-3 max-w-2xl text-muted">{text}</p>}
      </div>
    </section>
  );
}
