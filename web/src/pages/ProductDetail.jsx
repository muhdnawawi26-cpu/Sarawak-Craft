import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, Heart, MapPin, RotateCcw, ShoppingCart, Truck } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import ProductCard from '../components/ProductCard';
import QuantityStepper from '../components/QuantityStepper';
import { RowTitle } from '../components/SectionTitle';
import Stars from '../components/Stars';
import { useShop } from '../context/ShopContext';
import { findArtisan } from '../data/artisans';
import { formatPrice } from '../format';
import NotFound from './NotFound';

export default function ProductDetail() {
  const { id } = useParams();
  const { findProduct, catalogState } = useShop();
  const product = findProduct(id);

  if (!product && catalogState === 'loading') return <p className="container-page py-20 text-center text-muted">Loading…</p>;
  // Keyed by id so the quantity resets when moving to a related product.
  if (!product) return <NotFound />;
  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }) {
  const { addToCart, wishlist, toggleWishlist, products, maxQuantity } = useShop();
  const [quantity, setQuantity] = useState(1);
  const navigate = useNavigate();

  const category = { slug: product.category, name: product.categoryName };
  const soldOut = product.stock < 1;
  const maxBuy = Math.min(product.stock, maxQuantity);
  const artisan = findArtisan(product.artisanId); // the artisan stories are static pages
  const saved = wishlist.includes(product.id);
  const related = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4);

  function changeQuantity(next) {
    setQuantity(Math.min(Math.max(1, next), Math.max(1, maxBuy)));
  }

  function buyNow() {
    addToCart(product.id, quantity);
    navigate('/checkout');
  }

  return (
    <>
      <PageHeader
        crumbs={[
          { label: 'Shop', to: '/shop' },
          { label: category.name, to: `/shop?category=${category.slug}` },
          { label: product.name },
        ]}
      />

      <section className="container-page grid gap-10 py-10 lg:grid-cols-2">
        <div className="card self-start overflow-hidden">
          <img src={product.image} alt={product.name} className="aspect-[4/3] w-full object-cover" />
        </div>

        <div>
          <Link
            to={`/shop?category=${category.slug}`}
            className="inline-block rounded-full bg-beige px-3 py-1 text-xs font-medium text-maroon hover:bg-gold/40"
          >
            {category.name}
          </Link>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{product.name}</h1>
          <div className="mt-3">
            <Stars rating={product.rating} reviews={product.reviews} size={16} />
          </div>
          <p className="mt-4 text-3xl font-semibold text-maroon">{formatPrice(product.price)}</p>
          <p className={`mt-1 text-sm font-medium ${soldOut ? 'text-maroon' : product.stock <= 5 ? 'text-antique' : 'text-forest'}`}>
            {soldOut ? 'Sold out' : product.stock <= 5 ? `Only ${product.stock} left` : `In stock (${product.stock} available)`}
          </p>
          <p className="mt-5 leading-relaxed text-cocoa">{product.description}</p>

          <dl className="mt-6 grid grid-cols-[7rem_1fr] gap-y-2 border-y border-beige py-4 text-sm">
            <dt className="text-muted">Materials</dt>
            <dd className="text-ink">{product.materials}</dd>
            <dt className="text-muted">Size</dt>
            <dd className="text-ink">{product.size}</dd>
            {artisan && (
              <>
                <dt className="text-muted">Made by</dt>
                <dd>
                  <Link to={`/artisans/${artisan.id}`} className="font-medium text-maroon hover:underline">
                    {artisan.name}
                  </Link>
                  <span className="text-muted">, {artisan.location}</span>
                </dd>
              </>
            )}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityStepper value={quantity} label={product.name} onChange={changeQuantity} max={maxBuy} />
            <button type="button" onClick={() => addToCart(product.id, quantity)} disabled={soldOut} className="btn btn-primary flex-1 py-3 disabled:cursor-not-allowed disabled:opacity-50">
              <ShoppingCart size={18} /> Add to Cart
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className="icon-btn h-12 w-12 border border-beige bg-white text-maroon"
            >
              <Heart size={20} className={saved ? 'fill-maroon' : ''} />
            </button>
          </div>
          <button type="button" onClick={buyNow} disabled={soldOut} className="btn btn-gold mt-3 w-full py-3 disabled:cursor-not-allowed disabled:opacity-50">
            Buy Now
          </button>

          <ul className="mt-6 space-y-2 text-sm text-cocoa">
            <li className="flex items-center gap-2">
              <BadgeCheck size={18} className="text-forest" /> Handmade in Sarawak
            </li>
            <li className="flex items-center gap-2">
              <Truck size={18} className="text-forest" /> Free standard delivery on orders from RM 150
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw size={18} className="text-forest" /> 14-day returns on unused items
            </li>
          </ul>
        </div>
      </section>

      {artisan && (
        <section className="container-page pb-6">
          <div className="card bg-lattice flex flex-col items-center gap-6 bg-ivory p-6 sm:flex-row">
            <img src={artisan.image} alt={`Portrait of ${artisan.name}`} className="h-24 w-24 rounded-full border-4 border-gold/60 object-cover" />
            <div className="flex-1 text-center sm:text-left">
              <p className="font-script text-xl text-bronze">Meet the maker</p>
              <h3 className="text-xl font-bold">{artisan.name}</h3>
              <p className="mt-1 flex items-center justify-center gap-1 text-xs text-muted sm:justify-start">
                <MapPin size={13} /> {artisan.craft}, {artisan.location}
              </p>
              <p className="mt-2 text-sm text-cocoa">{artisan.intro}</p>
            </div>
            <Link to={`/artisans/${artisan.id}`} className="btn btn-outline">
              View Profile
            </Link>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="container-page py-12">
          <RowTitle title="You May Also Like" linkText="View Category" linkTo={`/shop?category=${category.slug}`} />
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
