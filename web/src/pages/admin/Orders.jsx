import { useState } from 'react';
import { api } from '../../api';
import Pager from '../../components/Pager';
import StatusBadge, { statusLabel } from '../../components/StatusBadge';
import { useShop } from '../../context/ShopContext';
import { STATUSES, TRANSITIONS } from '../../../../shared/orderStatus.js';
import { formatPrice } from '../../format';
import useApiList from './useApiList';

export default function Orders() {
  const { showToast, loadCatalog } = useShop();
  const [filters, setFilters] = useState({ status: '', q: '', from: '', to: '', page: 1 });
  const { data, error, reload } = useApiList('/admin/orders', filters);

  function change(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value, page: 1 });
  }

  async function move(order, status) {
    if (!status) return;
    try {
      await api(`/admin/orders/${order.id}/status`, { method: 'PATCH', body: { status } });
      showToast(`${order.number} is now ${statusLabel(status)}.`);
      reload();
      loadCatalog(); // cancelling gives stock back
    } catch (problem) {
      showToast(problem.message, 'info');
    }
  }

  return (
    <div className="space-y-4">
      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" value={filters.q} onChange={change} placeholder="Order no., name or email" className="input" />
        </div>
        <div>
          <label htmlFor="status" className="label">Status</label>
          <select id="status" name="status" value={filters.status} onChange={change} className="input">
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{statusLabel(status)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="from" className="label">From</label>
          <input id="from" name="from" type="date" value={filters.from} onChange={change} className="input" />
        </div>
        <div>
          <label htmlFor="to" className="label">To</label>
          <input id="to" name="to" type="date" value={filters.to} onChange={change} className="input" />
        </div>
      </form>

      {error && <p role="alert" className="text-maroon">{error}</p>}
      {data && (
        <div className="card overflow-x-auto p-4">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-2 font-medium">Order</th><th className="font-medium">Customer</th><th className="font-medium">Total</th>
                <th className="font-medium">Status</th><th className="font-medium">Change status</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((order) => (
                <tr key={order.id} className="border-t border-beige align-top">
                  <td className="py-3">
                    <p className="font-semibold text-ink">{order.number}</p>
                    <p className="text-xs text-muted">{order.createdAt.slice(0, 16)} · {order.items.length} item(s) · {order.paymentMethod.toUpperCase()}</p>
                  </td>
                  <td>{order.customer}<p className="text-xs text-muted">{order.customerEmail}</p></td>
                  <td>{formatPrice(order.total)}</td>
                  <td><StatusBadge status={order.status} /></td>
                  <td>
                    {TRANSITIONS[order.status].length === 0 ? (
                      <span className="text-xs text-muted">Final</span>
                    ) : (
                      <select aria-label={`Change status of ${order.number}`} value="" onChange={(event) => move(order, event.target.value)} className="input py-1.5">
                        <option value="">Move to…</option>
                        {TRANSITIONS[order.status].map((status) => (
                          <option key={status} value={status}>{statusLabel(status)}</option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.items.length === 0 && <p className="py-8 text-center text-muted">No orders match.</p>}
          <Pager page={data.page} pages={data.pages} total={data.total} onPage={(page) => setFilters({ ...filters, page })} />
        </div>
      )}
    </div>
  );
}
