import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

export default function ArtisanCard({ artisan }) {
  return (
    <article className="card group flex h-full flex-col items-center p-6 text-center transition duration-300 hover:-translate-y-1">
      <div className="rounded-full bg-gradient-to-br from-gold to-maroon p-1">
        <img
          src={artisan.image}
          alt={`Portrait of ${artisan.name}`}
          loading="lazy"
          className="h-32 w-32 rounded-full border-4 border-white object-cover"
        />
      </div>
      <h3 className="mt-4 text-lg font-bold">{artisan.name}</h3>
      <p className="font-script text-xl text-bronze">{artisan.craft}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted">
        <MapPin size={13} /> {artisan.location}, Sarawak
      </p>
      <p className="mt-3 flex-1 text-sm text-cocoa">{artisan.intro}</p>
      <Link to={`/artisans/${artisan.id}`} className="btn btn-outline mt-5 px-5 py-2">
        View Profile
      </Link>
    </article>
  );
}
