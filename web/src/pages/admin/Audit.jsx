import { useState } from 'react';
import Pager from '../../components/Pager';
import useApiList from './useApiList';

const ACTION_NAMES = {
  'product.price': 'Price changed', 'product.stock': 'Stock changed', 'product.availability': 'Availability changed',
  'product.create': 'Product created', 'product.update': 'Product edited', 'order.status': 'Order status changed',
  'category.create': 'Category created', 'category.update': 'Category edited', 'category.delete': 'Category deleted',
  'member.status': 'Member status changed',
};

export default function Audit() {
  const [page, setPage] = useState(1);
  const { data, error } = useApiList('/admin/audit', { page });
  const emails = useApiList('/admin/emails', {});

  return (
    <div className="space-y-6">
      <div className="card overflow-x-auto p-4">
        <h2 className="text-lg font-bold">Audit log</h2>
        <p className="text-sm text-muted">Every price, stock and order-status change made by an administrator.</p>
        {error && <p role="alert" className="mt-2 text-maroon">{error}</p>}
        {data && (
          <>
            <table className="mt-3 w-full min-w-[36rem] text-sm">
              <thead className="text-left text-muted">
                <tr><th className="py-2 font-medium">When</th><th className="font-medium">Admin</th><th className="font-medium">Action</th><th className="font-medium">Item</th><th className="font-medium">Old → New</th></tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.id} className="border-t border-beige">
                    <td className="py-2">{row.at.slice(0, 16)}</td>
                    <td>{row.admin}</td>
                    <td>{ACTION_NAMES[row.action] || row.action}</td>
                    <td>{row.entityId}</td>
                    <td>{row.oldValue ?? '–'} → {row.newValue ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </div>

      <div className="card overflow-x-auto p-4">
        <h2 className="text-lg font-bold">Emails sent</h2>
        <p className="text-sm text-muted">Receipts and status notices. They are saved here even when no mail service is connected.</p>
        {emails.data && (
          <table className="mt-3 w-full min-w-[30rem] text-sm">
            <thead className="text-left text-muted">
              <tr><th className="py-2 font-medium">When</th><th className="font-medium">To</th><th className="font-medium">Subject</th><th className="font-medium">Status</th></tr>
            </thead>
            <tbody>
              {emails.data.items.map((mail) => (
                <tr key={mail.id} className="border-t border-beige">
                  <td className="py-2">{mail.at.slice(0, 16)}</td><td>{mail.to}</td><td>{mail.subject}</td><td>{mail.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
