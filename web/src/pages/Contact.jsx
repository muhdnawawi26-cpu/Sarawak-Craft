import { useState } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useShop } from '../context/ShopContext';
import { loadSaved, saveValue } from '../storage';

const EMPTY_MESSAGE = { name: '', email: '', subject: 'General question', message: '' };

const CONTACT_DETAILS = [
  { icon: MapPin, title: 'Visit us', text: 'Kuching, Sarawak, Malaysia' },
  { icon: Phone, title: 'Call us', text: '+60 82-000 000' },
  { icon: Mail, title: 'Email us', text: 'hello@sarawakcraft.example' },
  { icon: Clock, title: 'Opening hours', text: 'Mon to Sat, 9am to 6pm' },
];

export default function Contact() {
  const { showToast } = useShop();
  const [form, setForm] = useState(EMPTY_MESSAGE);
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = 'Please enter a valid email address.';
    if (form.message.trim().length < 10) found.message = 'Please write at least 10 characters.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    saveValue('sc_messages', [...loadSaved('sc_messages', []), { ...form, date: new Date().toISOString() }]);
    setForm(EMPTY_MESSAGE);
    showToast('Thank you! Your message has been saved.');
  }

  return (
    <>
      <PageHeader
        title="Contact Us"
        text="Questions about an order, a custom piece or working with us as an artisan? We would love to hear from you."
        crumbs={[{ label: 'Contact' }]}
      />
      <section className="container-page grid gap-8 py-12 lg:grid-cols-[1fr_1.4fr]">
        <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {CONTACT_DETAILS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card flex items-center gap-4 p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-maroon text-cream">
                <Icon size={20} />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{title}</p>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-6 sm:p-8">
          <h2 className="text-2xl font-bold">Send a Message</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="label">
                Your name
              </label>
              <input id="name" name="name" value={form.name} onChange={handleChange} className="input" />
              {errors.name && <p className="mt-1 text-xs text-maroon">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input id="email" name="email" type="email" value={form.email} onChange={handleChange} className="input" />
              {errors.email && <p className="mt-1 text-xs text-maroon">{errors.email}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="subject" className="label">
              Subject
            </label>
            <select id="subject" name="subject" value={form.subject} onChange={handleChange} className="input">
              <option>General question</option>
              <option>My order</option>
              <option>Custom piece</option>
              <option>Becoming an artisan partner</option>
            </select>
          </div>
          <div>
            <label htmlFor="message" className="label">
              Message
            </label>
            <textarea id="message" name="message" rows={5} value={form.message} onChange={handleChange} className="input" />
            {errors.message && <p className="mt-1 text-xs text-maroon">{errors.message}</p>}
          </div>
          <button type="submit" className="btn btn-primary w-full py-3 sm:w-auto">
            Send Message
          </button>
          <p className="text-xs text-muted">Demo form: messages are saved in this browser only, not sent by email.</p>
        </form>
      </section>
    </>
  );
}
