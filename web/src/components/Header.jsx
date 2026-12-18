import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, LogOut, Menu, Search, ShoppingCart, User, X } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../format';
import Logo from './Logo';

// The Shop dropdown lists the categories that come from the database.
function buildNavItems(categories) {
  return [
  { label: 'Home', to: '/' },
  {
    label: 'Shop',
    to: '/shop',
    children: [
      { label: 'All Products', to: '/shop' },
      ...categories.map((category) => ({ label: category.name, to: `/shop?category=${category.slug}` })),
    ],
  },
  {
    label: 'About Sarawak',
    to: '/about',
    children: [
      { label: 'Our Heritage', to: '/about' },
      { label: 'Craft Traditions', to: '/about#crafts' },
      { label: 'Peoples of Sarawak', to: '/about#peoples' },
      { label: 'Heritage Stories', to: '/blog' },
    ],
  },
  { label: 'Our Artisans', to: '/artisans' },
  { label: 'Blog', to: '/blog' },
  { label: 'Contact', to: '/contact' },
  ];
}

function navClass({ isActive }) {
  const base = 'inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition';
  return isActive ? `${base} bg-maroon text-cream shadow-sm` : `${base} text-ink hover:text-maroon`;
}

function SearchBox({ onSearch }) {
  const { products } = useShop();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();

  const term = query.trim().toLowerCase();
  const matches = term
    ? products
        .filter((product) => {
          return product.name.toLowerCase().includes(term) || product.categoryName.toLowerCase().includes(term);
        })
        .slice(0, 5)
    : [];

  function finish() {
    setQuery('');
    setFocused(false);
    if (onSearch) onSearch();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!term) return;
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
    finish();
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="relative w-full">
      <Search size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Search for crafts..."
        aria-label="Search for crafts"
        className="w-full rounded-full border border-antique/40 bg-white/80 py-2.5 pr-4 pl-11 text-sm text-ink outline-none transition placeholder:text-muted focus:border-gold focus:bg-white focus:ring-2 focus:ring-gold/30"
      />

      {focused && term && (
        <div className="card absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden text-left">
          {matches.length === 0 && <p className="px-4 py-3 text-sm text-muted">No crafts match "{query.trim()}".</p>}
          {matches.map((product) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={finish}
              className="flex items-center gap-3 px-4 py-2 hover:bg-ivory"
            >
              <img src={product.image} alt="" className="h-10 w-12 rounded object-cover" />
              <span className="flex-1 text-sm text-ink">{product.name}</span>
              <span className="text-sm font-medium text-maroon">{formatPrice(product.price)}</span>
            </Link>
          ))}
          {matches.length > 0 && (
            <button
              type="submit"
              onMouseDown={(event) => event.preventDefault()}
              className="w-full cursor-pointer border-t border-beige px-4 py-2.5 text-left text-sm font-medium text-maroon hover:bg-ivory"
            >
              See all results for "{query.trim()}"
            </button>
          )}
        </div>
      )}
    </form>
  );
}

function DesktopNav() {
  const { categories } = useShop();
  const NAV_ITEMS = buildNavItems(categories);
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {NAV_ITEMS.map((item) => {
        if (!item.children) {
          return (
            <NavLink key={item.label} to={item.to} end={item.to === '/'} className={navClass}>
              {item.label}
            </NavLink>
          );
        }

        return (
          <div key={item.label} className="group relative">
            <NavLink to={item.to} className={navClass} aria-haspopup="true">
              {item.label}
              <ChevronDown size={15} className="transition group-hover:rotate-180" />
            </NavLink>
            <div className="invisible absolute top-full left-0 z-50 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <div className="card w-60 overflow-hidden py-2">
                {item.children.map((child) => (
                  <Link
                    key={child.label}
                    to={child.to}
                    onClick={(event) => event.currentTarget.blur()}
                    className="block px-4 py-2 text-sm text-cocoa transition hover:bg-ivory hover:pl-5 hover:text-maroon"
                  >
                    {child.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

// Logs out, tells the visitor, and goes back to the home page.
function useSignOut() {
  const { logout } = useAuth();
  const { showToast } = useShop();
  const navigate = useNavigate();
  return async function signOut() {
    // Leave first: a members-only page would otherwise send the logged-out visitor to /login.
    navigate('/');
    try {
      await logout();
      showToast('You have logged out.', 'info');
    } catch {
      showToast('Could not log out. Please try again.', 'info');
    }
  };
}

// The person icon: a plain "Log in" link for guests, a small menu with Log Out for signed-in users.
function AccountMenu() {
  const { user } = useAuth();
  const signOut = useSignOut();

  if (!user) {
    return (
      <Link to="/login" className="icon-btn" aria-label="Log in">
        <User size={22} />
      </Link>
    );
  }

  const home = user.role === 'admin' ? { to: '/admin', label: 'Admin Dashboard' } : { to: '/account', label: 'My Account' };
  return (
    <div className="group relative">
      <Link to={home.to} className="icon-btn" aria-label={`My account (${user.fullName})`} aria-haspopup="true">
        <User size={22} />
      </Link>
      <div className="invisible absolute top-full right-0 z-50 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <div className="card w-56 overflow-hidden py-2">
          <p className="truncate px-4 pt-1 pb-2 text-xs text-muted">Signed in as {user.fullName}</p>
          <Link to={home.to} onClick={(event) => event.currentTarget.blur()} className="block px-4 py-2 text-sm text-cocoa hover:bg-ivory hover:text-maroon">
            {home.label}
          </Link>
          {user.role === 'admin' && (
            <Link to="/account" onClick={(event) => event.currentTarget.blur()} className="block px-4 py-2 text-sm text-cocoa hover:bg-ivory hover:text-maroon">
              My Profile
            </Link>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.blur();
              signOut();
            }}
            className="flex w-full cursor-pointer items-center gap-2 border-t border-beige px-4 py-2 text-left text-sm text-cocoa hover:bg-ivory hover:text-maroon"
          >
            <LogOut size={16} /> Log Out
          </button>
        </div>
      </div>
    </div>
  );
}

function MobileMenu() {
  const { categories } = useShop();
  const { user } = useAuth();
  const signOut = useSignOut();
  const NAV_ITEMS = buildNavItems(categories);
  return (
    <nav aria-label="Mobile" className="container-page max-h-[70vh] overflow-y-auto border-t border-beige pb-6 lg:hidden">
      <ul className="divide-y divide-beige">
        {NAV_ITEMS.map((item) => (
          <li key={item.label} className="py-2">
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `block py-2 font-display text-lg ${isActive ? 'text-maroon' : 'text-ink'}`
              }
            >
              {item.label}
            </NavLink>
            {item.children && (
              <div className="grid grid-cols-2 gap-x-4 pb-2">
                {item.children.map((child) => (
                  <Link key={child.label} to={child.to} className="py-1.5 text-sm text-muted hover:text-maroon">
                    {child.label}
                  </Link>
                ))}
              </div>
            )}
          </li>
        ))}
        {user && (
          <li className="py-2">
            <button type="button" onClick={signOut} className="flex w-full cursor-pointer items-center gap-2 py-2 text-left font-display text-lg text-ink hover:text-maroon">
              <LogOut size={20} /> Log Out
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}

export default function Header() {
  const { cartCount, wishlist, setCartOpen } = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 8);
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? window.scrollY / scrollable : 0);
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 bg-cream/95 backdrop-blur transition-shadow ${scrolled ? 'shadow-[0_6px_20px_-12px_rgba(56,32,24,0.45)]' : ''}`}
    >
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[38%] [mask-image:linear-gradient(to_left,black_30%,transparent)] lg:block">
        <img src="/photos/hero-assembly.jpg" alt="" className="h-full w-full object-cover object-[75%_45%] opacity-30" />
      </div>

      <div
        className={`container-page relative flex items-center gap-2 transition-all duration-300 sm:gap-4 ${scrolled ? 'py-2' : 'py-3'}`}
      >
        <div>
          <Logo large compact={scrolled} />
        </div>

        <div className="hidden flex-1 flex-col items-center gap-2.5 lg:flex">
          <DesktopNav />
          <div
            className={`w-full max-w-md overflow-visible transition-all duration-300 ${scrolled ? 'max-h-0 opacity-0 [&_form]:pointer-events-none' : 'max-h-12 opacity-100'}`}
          >
            <SearchBox />
          </div>
        </div>

        <div className="relative z-10 ml-auto flex items-center sm:gap-1 lg:ml-0">
          <AccountMenu />
          <Link to="/wishlist" className="icon-btn" aria-label={`Wishlist, ${wishlist.length} items`}>
            <Heart size={22} />
            {wishlist.length > 0 && <span className="badge-count">{wishlist.length}</span>}
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="icon-btn"
            aria-label={`Open cart, ${cartCount} items`}
          >
            <ShoppingCart size={22} />
            <span className="badge-count">{cartCount}</span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="icon-btn lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      <div className="container-page pb-3 lg:hidden">
        <SearchBox onSearch={() => setMenuOpen(false)} />
      </div>

      {menuOpen && <MobileMenu />}
      <div className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gold" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
    </header>
  );
}
