import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { loadSaved, saveValue } from '../storage';
import { PatternStrip } from './Decor';
import Logo from './Logo';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Brand icons are not part of lucide-react, so they are drawn here.
const SOCIAL_LINKS = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/',
    path: 'M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V9c0-.6.4-1 1-1z',
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/',
    path: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/',
    path: 'M22 8.2c-.2-1.5-1-2.5-2.5-2.7C17.2 5.2 12 5.2 12 5.2s-5.2 0-7.5.3C3 5.7 2.2 6.7 2 8.2 1.8 9.5 1.8 12 1.8 12s0 2.5.2 3.8c.2 1.5 1 2.5 2.5 2.7 2.3.3 7.5.3 7.5.3s5.2 0 7.5-.3c1.5-.2 2.3-1.2 2.5-2.7.2-1.3.2-3.8.2-3.8s0-2.5-.2-3.8zM10 15.2V8.8l5.2 3.2z',
  },
];

const EXPLORE_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Categories', to: '/categories' },
  { label: 'Our Artisans', to: '/artisans' },
  { label: 'About Sarawak', to: '/about' },
];

const SERVICE_LINKS = [
  { label: 'Contact Us', to: '/contact' },
  { label: 'FAQ', to: '/help/faq' },
  { label: 'Shipping Information', to: '/help/shipping' },
  { label: 'Return Policy', to: '/help/returns' },
  { label: 'Privacy Policy', to: '/help/privacy' },
  { label: 'Photo Credits', to: '/credits' },
];

function FooterLinks({ title, links }) {
  return (
    <div>
      <h3 className="mb-4 font-display text-lg text-gold">{title}</h3>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <Link to={link.to} className="text-sm text-cream/80 transition hover:pl-1 hover:text-gold">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Newsletter() {
  const { showToast } = useShop();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(address)) {
      setError('Please enter a valid email address.');
      return;
    }

    const subscribers = loadSaved('sc_newsletter', []);
    if (subscribers.includes(address)) {
      setError('');
      showToast('You are already subscribed. Thank you!', 'info');
      return;
    }
    saveValue('sc_newsletter', [...subscribers, address]);
    setEmail('');
    setError('');
    showToast('Thank you for subscribing to our newsletter!');
  }

  return (
    <div>
      <h3 className="mb-4 font-display text-lg text-gold">Newsletter</h3>
      <p className="mb-4 text-sm text-cream/80">
        New collections, artisan stories and offers, once a month.
      </p>
      <form onSubmit={handleSubmit} noValidate className="space-y-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Your email address"
          aria-invalid={Boolean(error)}
          className="w-full rounded-full border border-gold/40 bg-burgundy/60 px-4 py-2.5 text-sm text-cream outline-none placeholder:text-cream/50 focus:border-gold"
        />
        {error && <p className="text-xs text-gold">{error}</p>}
        <button type="submit" className="btn btn-gold w-full">
          Subscribe
        </button>
      </form>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="mt-auto bg-burgundy text-cream">
      <PatternStrip />
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/80">
            An online marketplace for handmade crafts from Sarawak, connecting you directly with the artisans who keep
            our heritage alive.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-cream/80">
            <li className="flex items-center gap-2">
              <MapPin size={16} className="text-gold" /> Kuching, Sarawak, Malaysia
            </li>
            <li className="flex items-center gap-2">
              <Phone size={16} className="text-gold" /> +60 82-000 000
            </li>
            <li className="flex items-center gap-2">
              <Mail size={16} className="text-gold" /> hello@sarawakcraft.example
            </li>
          </ul>
          <div className="mt-5 flex gap-3">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                aria-label={social.label}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/50 text-gold transition hover:bg-gold hover:text-burgundy"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d={social.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>
        <FooterLinks title="Explore" links={EXPLORE_LINKS} />
        <FooterLinks title="Customer Service" links={SERVICE_LINKS} />
        <Newsletter />
      </div>
      <div className="border-t border-gold/20">
        <p className="container-page py-5 text-center text-xs text-cream/70 sm:text-sm">
          © 2026 Sarawak Craft. Celebrating Sarawak's Heritage Through Craftsmanship.
        </p>
      </div>
    </footer>
  );
}
