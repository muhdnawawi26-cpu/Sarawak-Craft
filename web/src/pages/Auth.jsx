import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { checkEmail, checkRegistration, STATES } from '../../../shared/validation.js';
import Field, { inputProps } from '../components/Field';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

// Only follow redirects that stay on our own site.
function safeNext(searchParams) {
  const next = searchParams.get('next') || '';
  return next.startsWith('/') && !next.startsWith('//') ? next : '';
}

export function Login() {
  const { user, ready, login } = useAuth();
  const { showToast } = useShop();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const next = safeNext(searchParams);
  if (ready && user) return <Navigate to={next || (user.role === 'admin' ? '/admin' : '/account')} replace />;

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    const emailError = checkEmail(form.email);
    if (emailError) found.email = emailError;
    if (!form.password) found.password = 'Please enter your password.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const loggedIn = await login(form.email, form.password);
      showToast(`Welcome back, ${loggedIn.fullName.split(' ')[0]}!`);
      navigate(next || (loggedIn.role === 'admin' ? '/admin' : '/account'), { replace: true });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Log In" crumbs={[{ label: 'Log In' }]} />
      <section className="container-page max-w-md py-12">
        <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-8">
          {next === '/checkout' && <p className="rounded-lg bg-gold/10 p-3 text-sm text-cocoa">Please log in or register to finish your order. Your cart is saved.</p>}
          <Field label="Email" name="email" error={errors.email}>
            <input {...inputProps('email', form, errors, handleChange)} type="email" autoComplete="email" />
          </Field>
          <Field label="Password" name="password" error={errors.password}>
            <input {...inputProps('password', form, errors, handleChange)} type="password" autoComplete="current-password" />
          </Field>
          {message && (
            <p role="alert" className="text-sm text-maroon">
              {message}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary w-full py-3">
            {busy ? 'Logging in…' : 'Log In'}
          </button>
          <p className="text-center text-sm text-muted">
            New here?{' '}
            <Link to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="font-medium text-maroon hover:underline">
              Create an account
            </Link>
          </p>
        </form>
      </section>
    </>
  );
}

const EMPTY = { fullName: '', email: '', phone: '', address: '', city: '', postcode: '', state: 'Sarawak', password: '', confirmPassword: '' };

export function Register() {
  const { user, ready, register } = useAuth();
  const { showToast } = useShop();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const next = safeNext(searchParams);
  if (ready && user) return <Navigate to={next || '/account'} replace />;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = checkRegistration(form); // same rules the server applies again
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await register(form);
      showToast('Your account is ready. Welcome to Sarawak Craft!');
      navigate(next || '/account', { replace: true });
    } catch (error) {
      setErrors(error.fields);
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const props = (name) => inputProps(name, form, errors, handleChange);

  return (
    <>
      <PageHeader title="Create an Account" crumbs={[{ label: 'Register' }]} />
      <section className="container-page max-w-2xl py-12">
        <form onSubmit={handleSubmit} noValidate className="card grid gap-4 p-8 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Full name" name="fullName" error={errors.fullName}>
              <input {...props('fullName')} autoComplete="name" />
            </Field>
          </div>
          <Field label="Email" name="email" error={errors.email}>
            <input {...props('email')} type="email" autoComplete="email" />
          </Field>
          <Field label="Contact number" name="phone" error={errors.phone}>
            <input {...props('phone')} type="tel" autoComplete="tel" placeholder="012-876 5432" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Delivery address" name="address" error={errors.address}>
              <input {...props('address')} autoComplete="street-address" placeholder="Lot 12, Jalan Muara Tuang" />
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
          <Field label="Password" name="password" error={errors.password}>
            <input {...props('password')} type="password" autoComplete="new-password" />
          </Field>
          <Field label="Confirm password" name="confirmPassword" error={errors.confirmPassword}>
            <input {...props('confirmPassword')} type="password" autoComplete="new-password" />
          </Field>
          <p className="text-xs text-muted sm:col-span-2">
            Password: 10 to 64 characters with an uppercase letter, a lowercase letter, a number and a special character.
          </p>
          {message && (
            <p role="alert" className="text-sm text-maroon sm:col-span-2">
              {message}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary w-full py-3 sm:col-span-2">
            {busy ? 'Creating account…' : 'Create Account'}
          </button>
          <p className="text-center text-sm text-muted sm:col-span-2">
            Already have an account?{' '}
            <Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-medium text-maroon hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </section>
    </>
  );
}
