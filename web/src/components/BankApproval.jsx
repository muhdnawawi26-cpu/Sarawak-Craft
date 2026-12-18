import { Landmark } from 'lucide-react';
import { formatPrice } from '../format';

// Simulated bank approval page, shown after choosing FPX. No money moves.
export default function BankApproval({ bank, total, busy, onApprove, onCancel }) {
  return (
    <div className="container-page max-w-lg py-16">
      <div className="card p-6 text-center">
        <Landmark size={40} className="mx-auto text-maroon" />
        <h1 className="mt-3 text-2xl font-bold text-maroon">{bank}</h1>
        <p className="mt-1 text-sm text-muted">Online banking payment approval</p>
        <div className="mt-4 rounded-xl border border-gold/50 bg-gold/10 p-3 text-sm text-cocoa">
          <span className="font-semibold">Demo.</span> This simulates your bank&apos;s page. No real money is moved.
        </div>
        <p className="mt-6 text-sm text-muted">Pay to Sarawak Craft</p>
        <p className="text-3xl font-bold text-ink">{formatPrice(total)}</p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className="btn btn-outline flex-1">
            Cancel
          </button>
          <button type="button" onClick={onApprove} disabled={busy} className="btn btn-primary flex-1">
            {busy ? 'Please wait…' : 'Approve Payment'}
          </button>
        </div>
      </div>
    </div>
  );
}
