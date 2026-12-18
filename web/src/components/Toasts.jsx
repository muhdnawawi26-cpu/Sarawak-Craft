import { CircleCheck, Info, X } from 'lucide-react';
import { useShop } from '../context/ShopContext';

export default function Toasts() {
  const { toasts, dismissToast } = useShop();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 left-4 z-[60] flex flex-col items-end gap-2 sm:left-auto"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-toast pointer-events-auto flex w-full items-center gap-3 rounded-xl border-l-4 border-gold bg-ink px-4 py-3 text-sm text-cream shadow-xl sm:w-80"
        >
          {toast.type === 'info' ? (
            <Info size={20} className="shrink-0 text-gold" />
          ) : (
            <CircleCheck size={20} className="shrink-0 text-gold" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="cursor-pointer text-cream/60 hover:text-cream"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
