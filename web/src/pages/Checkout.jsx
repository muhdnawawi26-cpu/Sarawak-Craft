import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CreditCard, Info, Landmark, Lock, Wallet } from 'lucide-react';
import { BANKS, checkCard, checkContact, STATES } from '../../../shared/validation.js';
import { api } from '../api';
import BankApproval from '../components/BankApproval';
import Field, { inputProps } from '../components/Field';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { SHIPPING } from '../data/content';
import { formatPrice } from '../format';

const PAYMENT_METHODS = [
  { value: 'fpx', label: 'FPX Online Banking', icon: Landmark },
  { value: 'card', label: 'Credit / Debit Card', icon: CreditCard },
  { value: 'cod', label: 'Cash on Delivery', icon: Wallet },
];

const SUBMIT_LABELS = { fpx: 'Continue to Bank', card: 'Pay & Place Order', cod: 'Place Order' };

// The checkout form needs a logged-in member: visitors are sent to the login page first.
export default function Checkout() {
  const { user, ready } = useAuth();
  if (!ready) return <p className="container-page py-20 text-center text-muted">Loading…</p>;
  if (!user) return <Navigate to="/login?next=/checkout" replace />;
  if (user.role === 'admin') {
    return (
      <div className="container-page py-20 text-center">
        <p className="font-display text-xl text-ink">Administrator accounts cannot place orders.</p>
        <Link to="/admin" className="btn btn-primary mt-6">
          Go to the Dashboard
        </Link>
      </div>
    );
  }
  return <CheckoutForm user={user} />;
}

function CheckoutForm({ user }) {
  const { cartItems, cartTotal, clearCart, showToast, loadCatalog } = useShop();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user.fullName, phone: user.phone, address: user.address, city: user.city, postcode: user.postcode, state: user.state,
    delivery: 'standard', payment: 'fpx', notes: '',
    bank: '', cardName: '', cardNumber: '', cardExpiry: '', cardCvv: '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null); // an FPX order waiting on the bank page

  if (pendingOrder) {
    return <BankApproval bank={pendingOrder.bank} total={pendingOrder.total} busy={busy} onApprove={() => payAtBank('success')} onCancel={() => payAtBank('cancel')} />;
  }

  if (cartItems.length === 0) {
    return (
      <>
        <PageHeader title="Checkout" crumbs={[{ label: 'Checkout' }]} />
        <div className="container-page py-16 text-center">
          <p className="font-display text-xl text-ink">Your cart is empty</p>
          <p className="mt-2 text-muted">Add a few handmade pieces before checking out.</p>
          <Link to="/shop" className="btn btn-primary mt-6">
            Browse the Shop
          </Link>
        </div>
      </>
    );
  }

  let shippingFee = SHIPPING.express;
  if (form.delivery === 'standard') shippingFee = cartTotal >= SHIPPING.freeFrom ? 0 : SHIPPING.standard;
  const total = cartTotal + shippingFee;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  function fillErrors(found) {
    setErrors(found);
    showToast('Please check the highlighted fields.', 'info');
  }

  function finishOrder(order) {
    clearCart();
    loadCatalog(); // stock numbers changed
    navigate(`/orders/${order.id}?placed=1`);
  }

  async function payAtBank(result) {
    setBusy(true);
    try {
      const data = await api(`/orders/${pendingOrder.id}/pay`, { method: 'POST', body: { result } });
      if (result === 'success') {
        finishOrder(data.order);
        return;
      }
      showToast('The payment was cancelled. Your cart is still here.', 'info');
      loadCatalog();
      setPendingOrder(null);
    } catch (error) {
      showToast(error.message, 'info');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    // Check in the browser first; the server checks everything again.
    const found = checkContact(form);
    if (form.payment === 'fpx' && !form.bank) found.bank = 'Please choose your bank.';
    const card = { name: form.cardName, number: form.cardNumber, expiry: form.cardExpiry, cvv: form.cardCvv };
    if (form.payment === 'card') Object.assign(found, checkCard(card));
    if (Object.keys(found).length > 0) {
      fillErrors(found);
      return;
    }

    setBusy(true);
    try {
      const data = await api('/checkout', {
        method: 'POST',
        body: {
          items: cartItems.map(({ id, quantity }) => ({ id, quantity })),
          shipping: { fullName: form.fullName, phone: form.phone, address: form.address, city: form.city, postcode: form.postcode, state: form.state },
          delivery: form.delivery,
          payment: { method: form.payment, bank: form.bank, card },
          notes: form.notes,
        },
      });
      if (data.order.status === 'pending_payment') setPendingOrder(data.order);
      else finishOrder(data.order);
    } catch (error) {
      fillErrors(error.fields || {});
      showToast(error.message, 'info');
      if (error.status === 409) loadCatalog(); // stock probably changed, show the latest numbers
    } finally {
      setBusy(false);
    }
  }

  const props = (name) => inputProps(name, form, errors, handleChange);

  return (
    <>
      <PageHeader title="Checkout" crumbs={[{ label: 'Checkout' }]} />

      <form onSubmit={handleSubmit} noValidate className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-8">
          <div className="flex gap-3 rounded-xl border border-gold/50 bg-gold/10 p-4 text-sm text-cocoa">
            <Info size={20} className="shrink-0 text-antique" />
            <p>
              <span className="font-semibold">Demo checkout.</span> No real payment is processed. To pay by card, use the demo
              card 4242 4242 4242 4242, any future expiry and CVV 123.
            </p>
          </div>

          <fieldset className="card p-6">
            <legend className="px-2 font-display text-xl font-bold text-ink">Customer Details</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Full name" name="fullName" error={errors.fullName}>
                  <input {...props('fullName')} autoComplete="name" />
                </Field>
              </div>
              <div>
                <label htmlFor="email" className="label">
                  Email (for your receipt)
                </label>
                <input id="email" value={user.email} disabled className="input opacity-70" />
              </div>
              <Field label="Phone number" name="phone" error={errors.phone}>
                <input {...props('phone')} type="tel" autoComplete="tel" placeholder="012-345 6789" />
              </Field>
            </div>
          </fieldset>

          <fieldset className="card p-6">
            <legend className="px-2 font-display text-xl font-bold text-ink">Delivery Information</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Street address" name="address" error={errors.address}>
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
            </div>

            <p className="label mt-6">Delivery method</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { value: 'standard', title: 'Standard (3–5 working days)', price: cartTotal >= SHIPPING.freeFrom ? 'Free' : formatPrice(SHIPPING.standard) },
                { value: 'express', title: 'Express (1–2 working days)', price: formatPrice(SHIPPING.express) },
              ].map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition ${form.delivery === option.value ? 'border-maroon bg-maroon/5' : 'border-beige hover:border-gold'}`}
                >
                  <input type="radio" name="delivery" value={option.value} checked={form.delivery === option.value} onChange={handleChange} className="accent-maroon" />
                  <span className="flex-1 text-ink">{option.title}</span>
                  <span className="font-semibold text-maroon">{option.price}</span>
                </label>
              ))}
            </div>

            <div className="mt-4">
              <Field label="Order notes (optional)" name="notes">
                <textarea {...props('notes')} rows={3} maxLength={300} placeholder="Gift message or delivery instructions" />
              </Field>
            </div>
          </fieldset>

          <fieldset className="card p-6">
            <legend className="px-2 font-display text-xl font-bold text-ink">Payment Method</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-4 text-center text-sm transition ${form.payment === value ? 'border-maroon bg-maroon/5 text-maroon' : 'border-beige text-cocoa hover:border-gold'}`}
                >
                  <input type="radio" name="payment" value={value} checked={form.payment === value} onChange={handleChange} className="sr-only" />
                  <Icon size={24} />
                  {label}
                </label>
              ))}
            </div>

            {form.payment === 'fpx' && (
              <div className="mt-5">
                <Field label="Select your bank" name="bank" error={errors.bank}>
                  <select {...props('bank')}>
                    <option value="">Choose a bank</option>
                    {BANKS.map((bank) => (
                      <option key={bank}>{bank}</option>
                    ))}
                  </select>
                </Field>
                <p className="mt-3 text-xs text-muted">You will approve the payment on a simulated bank page next.</p>
              </div>
            )}

            {form.payment === 'card' && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Name on card" name="cardName" error={errors.cardName}>
                    <input {...props('cardName')} autoComplete="cc-name" placeholder="DEMO BUYER" />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Card number" name="cardNumber" error={errors.cardNumber}>
                    <input {...props('cardNumber')} inputMode="numeric" maxLength={19} autoComplete="cc-number" placeholder="4242 4242 4242 4242" />
                  </Field>
                </div>
                <Field label="Expiry (MM/YY)" name="cardExpiry" error={errors.cardExpiry}>
                  <input {...props('cardExpiry')} inputMode="numeric" maxLength={5} autoComplete="cc-exp" placeholder="12/34" />
                </Field>
                <Field label="CVV" name="cardCvv" error={errors.cardCvv}>
                  <input {...props('cardCvv')} type="password" inputMode="numeric" maxLength={3} autoComplete="cc-csc" placeholder="123" />
                </Field>
              </div>
            )}

            {form.payment === 'cod' && <p className="mt-4 text-sm text-muted">Pay the courier when your order arrives. Available for orders up to RM 500.</p>}
          </fieldset>
        </div>

        <aside className="lg:sticky lg:top-40 lg:self-start">
          <div className="card p-6">
            <h2 className="text-xl font-bold">Order Summary</h2>
            <ul className="mt-4 divide-y divide-beige">
              {cartItems.map(({ id, quantity, product }) => (
                <li key={id} className="flex items-center gap-3 py-3">
                  <img src={product.image} alt="" className="h-14 w-16 rounded-lg object-cover" />
                  <div className="flex-1 text-sm">
                    <p className="text-ink">{product.name}</p>
                    <p className="text-muted">Qty {quantity}</p>
                  </div>
                  <span className="text-sm font-medium">{formatPrice(product.price * quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-beige pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatPrice(cartTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-beige pt-3 text-base font-semibold text-ink">
                <dt>Total</dt>
                <dd className="text-maroon">{formatPrice(total)}</dd>
              </div>
            </dl>
            <button type="submit" disabled={busy} className="btn btn-primary mt-6 w-full py-3 text-base">
              <Lock size={16} /> {busy ? 'Please wait…' : SUBMIT_LABELS[form.payment]}
            </button>
            <Link to="/shop" className="mt-3 block text-center text-sm text-maroon hover:underline">
              Continue shopping
            </Link>
          </div>
        </aside>
      </form>
    </>
  );
}
