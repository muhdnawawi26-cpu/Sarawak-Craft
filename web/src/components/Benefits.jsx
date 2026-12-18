import { BadgeCheck, HandHeart, ShieldCheck, Truck } from 'lucide-react';
import { benefits } from '../data/content';
import Reveal from './Reveal';

const ICONS = { BadgeCheck, HandHeart, ShieldCheck, Truck };

export default function Benefits() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {benefits.map((benefit, index) => {
        const Icon = ICONS[benefit.icon];
        return (
          <Reveal key={benefit.title} delay={index * 100} className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-gold/60 bg-cream text-maroon">
              <Icon size={26} strokeWidth={1.6} />
            </span>
            <div>
              <h3 className="font-sans text-base font-semibold text-ink">{benefit.title}</h3>
              <p className="mt-1 text-sm text-muted">{benefit.text}</p>
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}
