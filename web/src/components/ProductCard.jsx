import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { formatPrice } from '../format';
import Stars from './Stars';

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const saved = wishlist.includes(product.id);
  const soldOut = product.stock < 1;

  return (
    <article className="group card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_-18px_rgba(56,32,24,0.5)]">
      <div className="relative">
        <Link to={`/product/${product.id}`} className="block aspect-[4/3] overflow-hidden bg-ivory">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          className="absolute top-2 right-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/90 text-maroon shadow transition hover:scale-110"
        >
          <Heart size={18} className={saved ? 'fill-maroon' : ''} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link to={`/product/${product.id}`} className="text-sm font-medium text-ink hover:text-maroon sm:text-[15px]">
          {product.name}
        </Link>
        <p className="mt-1.5 font-semibold text-maroon">{formatPrice(product.price)}</p>
        <div className="mt-1">
          <Stars compact rating={product.rating} reviews={product.reviews} />
        </div>
        <button
          type="button"
          onClick={() => addToCart(product.id)}
          disabled={soldOut}
          className="btn btn-primary mt-4 w-full px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        >
          <ShoppingCart size={16} />
          {soldOut ? 'Sold out' : 'Add to Cart'}
        </button>
      </div>
    </article>
  );
}
