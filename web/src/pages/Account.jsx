import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Package } from 'lucide-react';
import { checkContact, checkPassword, STATES } from '../../../shared/validation.js';
import { api, ApiError } from '../api';
import Field, { inputProps } from '../components/Field';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { formatPrice } from '../format';

const CANCELLABLE = ['pending_payment', 'confirmed'];

function ProfileForm() {
  const { user, saveProfile } = useAuth();
  const { showToast } = useShop();
  const [form, setForm] = useState({
    fullName: user.fullName, phone: user.phone, address: user.address, city: user.city, postcode: user.postcode, state: user.state,
  });
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = checkContact(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      await saveProfile(form);
      showToast('Your profile was updated.');
    } catch (error) {
      setErrors(error.fields || {});
      showToast(error.message, 'info');
    }
  }

  const props = (name) => inputProps(name, form, errors, handleChange);

  return (
    <form onSubmit={handleSubmit} noValidate className="card grid gap-4 p-6 sm:grid-cols-2">
      <h2 className="text-2xl font-bold sm:col-span-2">My Profile</h2>
      <div className="sm:col-span-2">
        <Field label="Full name" name="fullName" error={errors.fullName}>
          <input {...props('fullName')} autoComplete="name" />
        </Field>
      </div>
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" value={user.email} disabled className="input opacity-70" />
      </div>
      <Field label="Contact number" name="phone" error={errors.phone}>
        <input {...props('phone')} type="tel" autoComplete="tel" />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Delivery address" name="address" error={errors.address}>
          <input {...props('address')} autoComplete="street-address" />
        </Field>
      </div>
      <Field label="City / Town" name="city" error={errors.city}>
        <input {...props('city')} autoComplete="address-level2" />
      </Field>
      <Field label="Postcode" name="postcode" error={errors.postcode}>
        <input {...props('postcode')} inputMode="numeric" maxLength={5} autoComplete="postal-code" />
      </Field>
      <div className="sm:col-span-2">
        <Field label="State" name="state" error={errors.state}>
          <select {...props('state')}>
            {STATES.map((state) => (
              <option key={state}>{state}</option>
            ))}
          </select>
        </Field>
      </div>
      <button type="submit" className="btn btn-primary sm:col-span-2">
        Save Profile
      </button>
    </form>
  );
}

function PasswordForm() {
  const { showToast } = useShop();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Enter your current password.';
    const problem = checkPassword(form.newPassword);
    if (problem) found.newPassword = problem;
    else if (form.newPassword !== form.confirmPassword) found.confirmPassword = 'Passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    try {
      await api('/me/password', { method: 'PUT', body: form });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Your password was changed.');
    } catch (error) {
      setErrors(error.fields || {});
      showToast(error.message, 'info');
    }
  }

  const props = (name) => inputProps(name, form, errors, handleChange);

  return (
    <form onSubmit={handleSubmit} noValidate className="card grid gap-4 p-6 sm:grid-cols-3">
      <h2 className="text-2xl font-bold sm:col-span-3">Change Password</h2>
      <Field label="Current password" name="currentPassword" error={errors.currentPassword}>
        <input {...props('currentPassword')} type="password" autoComplete="current-password" />
      </Field>
      <Field label="New password" name="newPassword" error={errors.newPassword}>
        <input {...props('newPassword')} type="password" autoComplete="new-password" />
      </Field>
      <Field label="Confirm new password" name="confirmPassword" error={errors.confirmPassword}>
        <input {...props('confirmPassword')} type="password" autoComplete="new-password" />
      </Field>
      <button type="submit" className="btn btn-outline sm:col-span-3">
        Change Password
      </button>
    </form>
  );
}

function Orders() {
  const { showToast, loadCatalog } = useShop();
  const [orders, setOrders] = useState(null);

  function loadOrders() {
    api('/orders')
      .then((data) => setOrders(data.orders))
      .catch((error) => showToast(error.message, 'info'));
  }

  useEffect(loadOrders, []);

  async function cancel(order) {
    if (!window.confirm(`Cancel order ${order.number}?`)) return;
    try {
      await api(`/orders/${order.id}/cancel`, { method: 'POST', body: {} });
      showToast(`Order ${order.number} was cancelled.`, 'info');
      loadOrders();
      loadCatalog(); // the stock came back
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Could not cancel the order.', 'info');
    }
  }

  return (
    <div className="card p-6">
      <h2 className="flex items-center gap-2 text-2xl font-bold">
        <Package size={24} className="text-maroon" /> My Orders
      </h2>
      {orders === null && <p className="py-6 text-sm text-muted">Loading your orders…</p>}
      {orders && orders.length === 0 && (
        <div className="py-10 text-center">
          <p className="text-muted">You have not placed any orders yet.</p>
          <Link to="/shop" className="btn btn-primary mt-4">
            Start Shopping
          </Link>
        </div>
      )}
      {orders && orders.length > 0 && (
        <ul className="mt-4 divide-y divide-beige">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 text-sm">
              <div className="min-w-40 flex-1">
                <Link to={`/orders/${order.id}`} className="font-semibold text-ink hover:text-maroon">
                  {order.number}
                </Link>
                <p className="text-muted">
                  {new Date(`${order.createdAt.replace(' ', 'T')}Z`).toLocaleDateString('en-MY', { dateStyle: 'medium' })} • {order.items.length}{' '}
                  {order.items.length === 1 ? 'item' : 'items'}
                </p>
              </div>
              <StatusBadge status={order.status} />
              <span className="font-semibold text-maroon">{formatPrice(order.total)}</span>
              <div className="flex gap-2">
                <Link to={`/orders/${order.id}`} className="btn btn-outline px-3 py-1.5 text-xs">
                  Receipt
                </Link>
                {CANCELLABLE.includes(order.status) && (
                  <button type="button" onClick={() => cancel(order)} className="btn btn-outline px-3 py-1.5 text-xs">
                    Cancel
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Account() {
  const { user, ready, logout } = useAuth();
  const { wishlist, showToast } = useShop();
  const navigate = useNavigate();

  if (!ready) return <p className="container-page py-20 text-center text-muted">Loading…</p>;
  if (!user) return <Navigate to="/login?next=/account" replace />;

  async function signOut() {
    navigate('/'); // leave first, or the logged-out check above sends us to /login
    await logout();
    showToast('You have logged out.', 'info');
  }

  return (
    <>
      <PageHeader title={`Welcome, ${user.fullName.split(' ')[0]}`} text={user.email} crumbs={[{ label: 'Account' }]} />
      <section className="container-page grid gap-8 py-12 lg:grid-cols-[16rem_1fr]">
        <div className="space-y-3 lg:self-start">
          {user.role === 'admin' && (
            <Link to="/admin" className="card flex items-center gap-3 p-4 hover:text-maroon">
              <LayoutDashboard size={20} className="text-maroon" /> Admin Dashboard
            </Link>
          )}
          <Link to="/wishlist" className="card flex items-center gap-3 p-4 hover:text-maroon">
            <Heart size={20} className="text-maroon" /> Wishlist ({wishlist.length})
          </Link>
          <button type="button" onClick={signOut} className="card flex w-full cursor-pointer items-center gap-3 p-4 hover:text-maroon">
            <LogOut size={20} className="text-maroon" /> Log Out
          </button>
        </div>

        <div className="space-y-8">
          {user.role === 'member' && <Orders />}
          <ProfileForm />
          <PasswordForm />
        </div>
      </section>
    </>
  );
}
