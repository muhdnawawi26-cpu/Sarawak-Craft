import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import ProductCard from '../components/ProductCard';
import { useShop } from '../context/ShopContext';
import { api, queryString } from '../api';

const PAGE_SIZE = 8;

const SORT_OPTIONS = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name: A to Z' },
];

const PRICE_RANGES = [
  { value: 'all', label: 'All prices' },
  { value: 'under-50', label: 'Under RM 50', maxPrice: 49.99 },
  { value: '50-100', label: 'RM 50 to RM 100', minPrice: 50, maxPrice: 100 },
  { value: 'over-100', label: 'Over RM 100', minPrice: 100.01 },
];

function FilterButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${active ? 'bg-maroon text-cream' : 'text-cocoa hover:bg-beige hover:text-maroon'}`}
    >
      {children}
    </button>
  );
}

export default function Shop() {
  const { categories } = useShop();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The products on this page, fetched from our own API every time a filter changes (no page reload).
  const [result, setResult] = useState({ items: [], total: 0, pages: 1 });
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [retryKey, setRetryKey] = useState(0);

  const query = searchParams.get('q') || '';
  const categorySlug = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'popular';
  const priceValue = searchParams.get('price') || 'all';
  const page = Number(searchParams.get('page')) || 1;

  const category = categories.find((item) => item.slug === categorySlug);
  const priceRange = PRICE_RANGES.find((range) => range.value === priceValue) || PRICE_RANGES[0];

  useEffect(() => {
    let cancelled = false; // ignore an old answer that arrives after a newer request
    setStatus('loading');
    const url = `/products${queryString({
      q: query, category: categorySlug, sort, page, pageSize: PAGE_SIZE, minPrice: priceRange.minPrice, maxPrice: priceRange.maxPrice,
    })}`;

    api(url)
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [query, categorySlug, sort, page, priceRange.minPrice, priceRange.maxPrice, retryKey]);

  // Changing a filter always goes back to page 1.
  function updateParam(key, value, defaultValue = '') {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams({});
  }

  let title = 'Shop All Crafts';
  if (category) title = category.name;
  if (query) title = `Results for "${query}"`;

  const allCount = categories.reduce((sum, item) => sum + item.productCount, 0);

  return (
    <>
      <PageHeader
        title={title}
        text={category ? category.description : 'Handmade pieces from artisans across Sarawak, delivered across Malaysia.'}
        crumbs={category ? [{ label: 'Shop', to: '/shop' }, { label: category.name }] : [{ label: 'Shop' }]}
      />

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[15rem_1fr]">
        <aside className={`${filtersOpen ? 'block' : 'hidden'} space-y-8 lg:block`}>
          <div>
            <h2 className="mb-3 font-sans text-sm font-semibold tracking-wider text-muted uppercase">Categories</h2>
            <div className="space-y-1">
              <FilterButton active={!category} onClick={() => updateParam('category', '')}>
                All Crafts <span className="text-xs opacity-70">{allCount}</span>
              </FilterButton>
              {categories.map((item) => (
                <FilterButton key={item.slug} active={category?.slug === item.slug} onClick={() => updateParam('category', item.slug)}>
                  {item.name}
                  <span className="text-xs opacity-70">{item.productCount}</span>
                </FilterButton>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 font-sans text-sm font-semibold tracking-wider text-muted uppercase">Price</h2>
            <div className="space-y-1">
              {PRICE_RANGES.map((range) => (
                <FilterButton key={range.value} active={priceRange.value === range.value} onClick={() => updateParam('price', range.value, 'all')}>
                  {range.label}
                </FilterButton>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpen(!filtersOpen)}
              className="btn btn-outline px-4 py-2 lg:hidden"
              aria-expanded={filtersOpen}
            >
              <SlidersHorizontal size={16} /> {filtersOpen ? 'Hide Filters' : 'Filters'}
            </button>
            <p className="text-sm text-muted" aria-live="polite">
              {status === 'loading' ? (
                'Loading…'
              ) : status === 'error' ? (
                'Unable to load count'
              ) : (
                <>
                  <span className="font-semibold text-ink">{result.total}</span> {result.total === 1 ? 'product' : 'products'}
                </>
              )}
            </p>
            {query && (
              <button
                type="button"
                onClick={() => updateParam('q', '')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-beige px-3 py-1 text-xs text-cocoa hover:bg-gold/40"
              >
                Search: {query} <X size={12} />
              </button>
            )}
            <label className="ml-auto flex items-center gap-2 text-sm text-muted">
              Sort by
              <select
                value={sort}
                onChange={(event) => updateParam('sort', event.target.value, 'popular')}
                className="cursor-pointer rounded-full border border-beige bg-white px-4 py-2 text-sm text-ink outline-none focus:border-gold"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {status === 'error' && (
            <div className="card px-6 py-12 text-center">
              <p className="font-display text-xl text-ink">We could not load the products</p>
              <p className="mt-2 text-sm text-muted">Please check your connection and try again.</p>
              <button
              type="button"
              onClick={() => setRetryKey((count) => count + 1)}
              className="btn btn-primary mt-6"
              >
                Try Again
                </button>
                </div>
              )}

          {status === 'ready' && result.items.length === 0 && (
            <div className="card flex flex-col items-center px-6 py-16 text-center">
              <p className="font-display text-xl text-ink">No crafts match your filters</p>
              <p className="mt-2 text-sm text-muted">Try another word or clear the filters to see everything.</p>
              <button type="button" onClick={clearFilters} className="btn btn-primary mt-6">
                Clear Filters
              </button>
            </div>
          )}

          {result.items.length > 0 && status !== 'error' && (
            <div className={`grid grid-cols-2 gap-4 transition-opacity sm:gap-5 md:grid-cols-3 xl:grid-cols-4 ${status === 'loading' ? 'opacity-50' : ''}`}>
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {status !== 'error' && result.pages > 1 && (
            <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => updateParam('page', String(page - 1), '1')}
                disabled={page <= 1}
                aria-label="Previous page"
                className="icon-btn border border-beige bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>
              {Array.from({ length: result.pages }, (_, index) => index + 1).map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => updateParam('page', String(number), '1')}
                  aria-current={number === result.page ? 'page' : undefined}
                  aria-label={`Page ${number}`}
                  className={`h-11 w-11 cursor-pointer rounded-full text-sm font-medium ${number === result.page ? 'bg-maroon text-cream' : 'border border-beige bg-white text-cocoa hover:border-gold'}`}
                >
                  {number}
                </button>
              ))}
              <button
                type="button"
                onClick={() => updateParam('page', String(page + 1), '1')}
                disabled={page >= result.pages}
                aria-label="Next page"
                className="icon-btn border border-beige bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </nav>
          )}
        </div>
      </div>
    </>
  );
}
