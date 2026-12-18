import { ChevronLeft, ChevronRight } from 'lucide-react';

// Previous / Next buttons for the admin tables.
export default function Pager({ page, pages, total, onPage }) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted">
      <span>{total} in total</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="icon-btn border border-beige bg-white disabled:opacity-40">
          <ChevronLeft size={18} />
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page" className="icon-btn border border-beige bg-white disabled:opacity-40">
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
