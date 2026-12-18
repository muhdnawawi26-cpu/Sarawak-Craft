import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { CircleCheck, Mail, Printer } from 'lucide-react';
import { api } from '../api';
import BankApproval from '../components/BankApproval';
import PageHeader from '../components/PageHeader';
import StatusBadge, { statusLabel } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { formatPrice } from '../format';

const PAYMENT_NAMES = { fpx: 'FPX Online Banking', card: 'Credit / Debit Card', cod: 'Cash on Delivery' };

// Receipt for one order. Also the place to finish an FPX payment that is still waiting.
export default function OrderReceipt() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user, ready } = useAuth();
  const { showToast, loadCatalog } = useShop();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [atBank, setAtBank] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    api(`/orders/${id}`)
      .then((data) => setOrder(data.order))
      .catch((problem) => setError(problem.message));
  }, [id, user]);

  if (!ready) return <p className="container-page py-20 text-center text-muted">Loading…</p>;
  if (!user) return <Navigate to={`/login?next=/orders/${id}`} replace />;
  if (error) {
    return (
      <div className="container-page py-20 text-center">
        <p className="font-display text-xl text-ink">{error}</p>
        <Link to="/account" className="btn btn-primary mt-6">
          Back to My Account
        </Link>
      </div>
    );
  }
  if (!order) return <p className="container-page py-20 text-center text-muted">Loading your receipt…</p>;

  async function finishPayment(result) {
    setBusy(true);
    try {
      const data = await api(`/orders/${order.id}/pay`, { method: 'POST', body: { result } });
      setOrder({ ...order, status: data.order.status });
      showToast(result === 'success' ? 'Payment received. Thank you!' : 'The payment was cancelled.', result === 'success' ? 'success' : 'info');
      loadCatalog();
    } catch (problem) {
      showToast(problem.message, 'info');
    } finally {
      setBusy(false);
      setAtBank(false);
    }
  }

  if (atBank) {
    return <BankApproval bank={order.bank} total={order.total} busy={busy} onApprove={() => finishPayment('success')} onCancel={() => finishPayment('cancel')} />;
  }

  const justPlaced = searchParams.get('placed') === '1';
  const date = new Date(`${order.createdAt.replace(' ', 'T')}Z`).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <>
      <PageHeader title={justPlaced ? 'Thank you for your order!' : 'Order Receipt'} crumbs={[{ label: 'My Account', to: '/account' }, { label: order.number }]} />
      <section className="container-page max-w-3xl py-10">
        {justPlaced && order.status !== 'pending_payment' && (
          <p className="mb-6 flex items-start gap-2 rounded-xl border border-forest/30 bg-forest/5 p-4 text-sm text-cocoa">
            <CircleCheck size={20} className="shrink-0 text-forest" />
            <span>
              Your order <b>{order.number}</b> is {statusLabel(order.status).toLowerCase()}. This is a demo shop, so no real payment was taken.
            </span>
          </p>
        )}
        {order.status !== 'pending_payment' && order.status !== 'failed' && (
          <p className="mb-6 flex items-center gap-2 text-sm text-muted">
            <Mail size={16} /> A receipt email was sent to {user.email}.
          </p>
        )}

        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">{order.number}</h2>
              <p className="text-sm text-muted">{date}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>

          {order.status === 'pending_payment' && order.paymentMethod === 'fpx' && (
            <div className="mt-4 rounded-xl border border-gold/50 bg-gold/10 p-4 text-sm text-cocoa">
              This order is waiting for your bank payment. Unpaid orders are cancelled after 30 minutes.
              <button type="button" onClick={() => setAtBank(true)} className="btn btn-primary mt-3 block">
                Pay Now at {order.bank}
              </button>
            </div>
          )}

          <ul className="mt-6 divide-y divide-beige text-sm">
            {order.items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-3 py-2">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-beige pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Delivery ({order.delivery})</dt>
              <dd>{order.shippingFee === 0 ? 'Free' : formatPrice(order.shippingFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-beige pt-3 text-base font-semibold text-ink">
              <dt>Total</dt>
              <dd className="text-maroon">{formatPrice(order.total)}</dd>
            </div>
          </dl>

          <div className="mt-6 grid gap-6 border-t border-beige pt-4 text-sm sm:grid-cols-2">
            <div>
              <h3 className="font-sans font-semibold text-ink">Delivery address</h3>
              <p className="mt-1 text-cocoa">
                {order.shipping.fullName}
                <br />
                {order.shipping.address}
                <br />
                {order.shipping.postcode} {order.shipping.city}, {order.shipping.state}
                <br />
                {order.shipping.phone}
              </p>
            </div>
            <div>
              <h3 className="font-sans font-semibold text-ink">Payment</h3>
              <p className="mt-1 text-cocoa">
                {PAYMENT_NAMES[order.paymentMethod]}
                {order.bank && ` (${order.bank})`}
              </p>
              <h3 className="mt-4 font-sans font-semibold text-ink">Status history</h3>
              <ol className="mt-1 space-y-1 text-cocoa">
                {order.history.map((entry, index) => (
                  <li key={index}>
                    {statusLabel(entry.to)} <span className="text-muted">· {new Date(`${entry.at.replace(' ', 'T')}Z`).toLocaleString('en-MY', { dateStyle: 'short', timeStyle: 'short' })}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => window.print()} className="btn btn-outline">
            <Printer size={16} /> Print Receipt
          </button>
          <Link to="/shop" className="btn btn-primary">
            Continue Shopping
          </Link>
          <Link to="/account" className="btn btn-outline">
            My Orders
          </Link>
        </div>
      </section>
    </>
  );
}
