import { useMemo, useState } from 'react';
import { useShop } from '../../context/ShopContext';
import ChartCanvas from '../../components/Chart';
import { statusLabel } from '../../components/StatusBadge';
import { STATUSES } from '../../../../shared/orderStatus.js';
import { formatPrice } from '../../format';
import useApiList from './useApiList';

const COLORS = ['#761C19', '#D9A441', '#435C43', '#B86C46', '#75604e', '#581714', '#B98535'];
// Defined outside the component so Chart.js is not rebuilt on every render.
const LINE_OPTIONS = { plugins: { legend: { display: false } } };
const BAR_OPTIONS = { indexAxis: 'y', plugins: { legend: { display: false } } };
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

function StatCard({ label, value, note }) {
  return (
    <div className="card p-4">
      <p className="text-xs tracking-wider text-muted uppercase">{label}</p>
      <p className="mt-1 text-2xl font-bold text-maroon">{value}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { categories } = useShop();
  const [filters, setFilters] = useState({ from: daysAgo(90), to: today(), category: '', status: 'sales' });
  const { data, error } = useApiList('/admin/dashboard', filters);

  function change(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  // Chart.js needs stable arrays, so they are rebuilt only when the data changes.
  const charts = useMemo(() => {
    if (!data) return null;
    return {
      timeLabels: data.salesOverTime.map((row) => row.day),
      timeData: [{ label: 'Sales (RM)', data: data.salesOverTime.map((row) => row.sales), borderColor: '#761C19', backgroundColor: 'rgba(118,28,25,0.12)', fill: true, tension: 0.3 }],
      categoryLabels: data.salesByCategory.map((row) => row.label),
      categoryData: [{ label: 'Sales (RM)', data: data.salesByCategory.map((row) => row.sales), backgroundColor: COLORS }],
      statusLabels: data.ordersByStatus.map((row) => statusLabel(row.status)),
      statusData: [{ data: data.ordersByStatus.map((row) => row.orders), backgroundColor: COLORS }],
    };
  }, [data]);

  return (
    <div className="space-y-6">
      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="from" className="label">From</label>
          <input id="from" name="from" type="date" value={filters.from} max={filters.to} onChange={change} className="input" />
        </div>
        <div>
          <label htmlFor="to" className="label">To</label>
          <input id="to" name="to" type="date" value={filters.to} min={filters.from} onChange={change} className="input" />
        </div>
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" name="category" value={filters.category} onChange={change} className="input">
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>{item.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="label">Order status</label>
          <select id="status" name="status" value={filters.status} onChange={change} className="input">
            <option value="sales">Sales (confirmed, processing, completed)</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{statusLabel(status)} only</option>
            ))}
          </select>
        </div>
      </form>

      {error && <p role="alert" className="text-maroon">{error}</p>}
      {!data && !error && <p className="text-muted">Loading the latest numbers…</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Total sales" value={formatPrice(data.totals.sales)} note="Products only, no delivery fees" />
            <StatCard label="Transactions" value={data.totals.transactions} note={`${data.totals.units} items sold`} />
            <StatCard label="Members" value={data.totals.members} />
            <StatCard label="Products" value={data.totals.products} />
            <StatCard label="Low stock" value={data.totals.lowStockCount} note="5 or fewer left" />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="card p-5 xl:col-span-2">
              <h2 className="text-lg font-bold">Sales over time</h2>
              {data.salesOverTime.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">No sales match these filters.</p>
              ) : (
                <ChartCanvas type="line" labels={charts.timeLabels} datasets={charts.timeData} label="Line chart of daily sales" options={LINE_OPTIONS} />
              )}
            </div>
            <div className="card p-5">
              <h2 className="text-lg font-bold">Sales by category</h2>
              {data.salesByCategory.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">No sales match these filters.</p>
              ) : (
                <ChartCanvas type="bar" labels={charts.categoryLabels} datasets={charts.categoryData} label="Bar chart of sales by category" options={BAR_OPTIONS} />
              )}
            </div>
            <div className="card p-5">
              <h2 className="text-lg font-bold">Orders by status</h2>
              {data.ordersByStatus.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">No orders match these filters.</p>
              ) : (
                <ChartCanvas type="doughnut" labels={charts.statusLabels} datasets={charts.statusData} label="Doughnut chart of orders by status" />
              )}
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="card p-5">
              <h2 className="text-lg font-bold">Top products</h2>
              <table className="mt-3 w-full text-sm">
                <thead className="text-left text-muted">
                  <tr><th className="py-1 font-medium">Product</th><th className="py-1 font-medium">Sold</th><th className="py-1 text-right font-medium">Sales</th></tr>
                </thead>
                <tbody>
                  {data.topProducts.map((row) => (
                    <tr key={row.label} className="border-t border-beige">
                      <td className="py-2">{row.label}</td><td>{row.units}</td><td className="text-right">{formatPrice(row.sales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card p-5">
              <h2 className="text-lg font-bold">Low-stock products</h2>
              {data.lowStock.length === 0 ? (
                <p className="py-6 text-sm text-muted">Every product has enough stock.</p>
              ) : (
                <table className="mt-3 w-full text-sm">
                  <thead className="text-left text-muted">
                    <tr><th className="py-1 font-medium">Product</th><th className="py-1 text-right font-medium">Left</th></tr>
                  </thead>
                  <tbody>
                    {data.lowStock.map((row) => (
                      <tr key={row.id} className="border-t border-beige">
                        <td className="py-2">{row.name}</td>
                        <td className={`text-right font-semibold ${row.stock === 0 ? 'text-maroon' : 'text-antique'}`}>{row.stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
