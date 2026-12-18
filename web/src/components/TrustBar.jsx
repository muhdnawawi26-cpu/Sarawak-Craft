import { HandHeart, ShieldCheck, Truck } from 'lucide-react';
import { PatternStrip } from './Decor';
import Reveal from './Reveal';

const ITEMS = [
  { icon: ShieldCheck, title: 'Secure Payment', text: '100% Secure' },
  { icon: Truck, title: 'Fast Delivery', text: 'Across Malaysia' },
  { icon: HandHeart, title: 'Support Local', text: 'Buy Local' },
];

// Strip under the featured products, closed with a traditional border pattern.
export default function TrustBar() {
  return (
    <section aria-label="Our promises" className="bg-lattice bg-ivory">
      <div className="container-page grid gap-4 py-6 sm:grid-cols-3">
        {ITEMS.map(({ icon: Icon, title, text }, index) => (
          <Reveal key={title} delay={index * 120} className="flex items-center justify-center gap-3 sm:border-r sm:border-gold/40 sm:last:border-r-0">
            <Icon size={34} strokeWidth={1.5} className="text-maroon" />
            <div>
              <p className="text-sm font-semibold text-ink">{title}</p>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <PatternStrip />
    </section>
  );
}
