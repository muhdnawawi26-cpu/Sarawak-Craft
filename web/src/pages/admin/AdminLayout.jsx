import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { ClipboardList, FolderTree, LayoutDashboard, LogOut, Package, ScrollText, Users } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useShop } from '../../context/ShopContext';

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/members', label: 'Members', icon: Users },
  { to: '/admin/audit', label: 'Audit Log', icon: ScrollText },
];

// Hiding this page is only for convenience: every admin API call is checked again on the server.
export default function AdminLayout() {
  const { user, ready, logout } = useAuth();
  const { showToast } = useShop();
  const navigate = useNavigate();

  async function signOut() {
    navigate('/'); // leave the admin area first, or the logged-out check below sends us to /login
    try {
      await logout();
      showToast('You have logged out.', 'info');
    } catch {
      showToast('Could not log out. Please try again.', 'info');
    }
  }

  if (!ready) return <p className="container-page py-20 text-center text-muted">Loading…</p>;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (user.role !== 'admin') {
    return (
      <div className="container-page py-20 text-center">
        <p className="font-display text-xl text-ink">This area is for administrators only.</p>
        <Link to="/" className="btn btn-primary mt-6">
          Back to the Shop
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Admin" crumbs={[{ label: 'Admin' }]} />
      <div className="container-page grid gap-8 py-8 lg:grid-cols-[13rem_1fr]">
        <nav aria-label="Admin" className="flex gap-2 overflow-x-auto lg:flex-col lg:self-start">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${isActive ? 'bg-maroon text-cream' : 'bg-white text-cocoa hover:bg-beige'}`
              }
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={signOut}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-cocoa transition hover:bg-beige lg:mt-4"
          >
            <LogOut size={18} /> Log Out
          </button>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </>
  );
}
