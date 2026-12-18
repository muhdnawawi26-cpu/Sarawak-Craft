import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({ value, onChange, label, max = 20, small = false }) {
  return (
    <div className="inline-flex items-center rounded-full border border-beige bg-white">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        aria-label={`Decrease quantity of ${label}`}
        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-cocoa hover:bg-ivory hover:text-maroon"
      >
        <Minus size={small ? 14 : 16} />
      </button>
      <span className={`${small ? 'w-7 text-sm' : 'w-10'} text-center font-medium text-ink`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase quantity of ${label}`}
        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-cocoa hover:bg-ivory hover:text-maroon disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus size={small ? 14 : 16} />
      </button>
    </div>
  );
}
