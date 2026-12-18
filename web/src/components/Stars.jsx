import { Star } from 'lucide-react';

export default function Stars({ rating, reviews, size = 14, compact = false }) {
  const fullStars = Math.round(rating);

  // Card version: one star with the score, like the marketplace reference.
  if (compact) {
    return (
      <div className="flex items-center gap-1 text-xs text-muted" aria-label={`Rated ${rating} out of 5`}>
        <Star size={size} className="fill-gold text-gold" />
        <span>
          {rating.toFixed(1)}
          {reviews !== undefined && ` (${reviews})`}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 text-xs text-muted">
      <div className="flex" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={star <= fullStars ? 'fill-gold text-gold' : 'fill-beige text-beige'}
          />
        ))}
      </div>
      <span>
        {rating.toFixed(1)}
        {reviews !== undefined && ` (${reviews})`}
      </span>
    </div>
  );
}
