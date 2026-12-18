const STATUS_STYLES = {
  pending_payment: { label: 'Pending Payment', style: 'bg-gold/20 text-bronze' },
  confirmed: { label: 'Confirmed', style: 'bg-forest/10 text-forest' },
  processing: { label: 'Processing', style: 'bg-forest/10 text-forest' },
  completed: { label: 'Completed', style: 'bg-forest text-white' },
  cancelled: { label: 'Cancelled', style: 'bg-maroon/10 text-maroon' },
  failed: { label: 'Failed', style: 'bg-maroon/10 text-maroon' },
};

export const statusLabel = (status) => (STATUS_STYLES[status] || { label: status }).label;

export default function StatusBadge({ status }) {
  const { label, style } = STATUS_STYLES[status] || { label: status, style: 'bg-beige text-cocoa' };
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${style}`}>{label}</span>;
}
