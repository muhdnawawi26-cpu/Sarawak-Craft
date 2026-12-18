import { useState } from 'react';
import { api } from '../../api';
import Pager from '../../components/Pager';
import { useShop } from '../../context/ShopContext';
import { formatPrice } from '../../format';
import useApiList from './useApiList';

export default function Members() {
  const { showToast } = useShop();
  const [filters, setFilters] = useState({ q: '', status: '', page: 1 });
  const { data, error, reload } = useApiList('/admin/members', filters);

  function change(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value, page: 1 });
  }

  async function toggle(member) {
    const status = member.status === 'active' ? 'suspended' : 'active';
    try {
      await api(`/admin/members/${member.id}`, { method: 'PATCH', body: { status } });
      showToast(`${member.fullName} is now ${status}.`, 'info');
      reload();
    } catch (problem) {
      showToast(problem.message, 'info');
    }
  }

  return (
    <div className="space-y-4">
      <form className="card grid gap-3 p-4 sm:grid-cols-2" onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="q" className="label">Search</label>
          <input id="q" name="q" value={filters.q} onChange={change} placeholder="Name or email" className="input" />
        </div>
        <div>
          <label htmlFor="status" className="label">Status</label>
          <select id="status" name="status" value={filters.status} onChange={change} className="input">
            <option value="">All members</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </form>

      {error && <p role="alert" className="text-maroon">{error}</p>}
      {data && (
        <div className="card overflow-x-auto p-4">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-muted">
              <tr><th className="py-2 font-medium">Member</th><th className="font-medium">Contact</th><th className="font-medium">Orders</th><th className="font-medium">Spent</th><th className="font-medium">Status</th></tr>
            </thead>
            <tbody>
              {data.items.map((member) => (
                <tr key={member.id} className="border-t border-beige">
                  <td className="py-3"><p className="font-semibold text-ink">{member.fullName}</p><p className="text-xs text-muted">{member.email}</p></td>
                  <td>{member.phone}<p className="text-xs text-muted">{member.city}, {member.state}</p></td>
                  <td>{member.orderCount}</td>
                  <td>{formatPrice(member.totalSpent)}</td>
                  <td>
                    <button type="button" onClick={() => toggle(member)} className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${member.status === 'active' ? 'bg-forest/10 text-forest' : 'bg-maroon/10 text-maroon'}`}>
                      {member.status === 'active' ? 'Active · Suspend' : 'Suspended · Restore'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.items.length === 0 && <p className="py-8 text-center text-muted">No members match.</p>}
          <Pager page={data.page} pages={data.pages} total={data.total} onPage={(page) => setFilters({ ...filters, page })} />
        </div>
      )}
    </div>
  );
}
