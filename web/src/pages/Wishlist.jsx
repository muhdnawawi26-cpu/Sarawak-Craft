import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import ProductCard from '../components/ProductCard';
import { useShop } from '../context/ShopContext';

export default function Wishlist() {
  const { wishlist, addToCart, findProduct } = useShop();
  const savedProducts = wishlist.map(findProduct).filter(Boolean);

  function addAllToCart() {
    for (const product of savedProducts) addToCart(product.id);
  }

  return (
    <>
      <PageHeader
        title="My Wishlist"
        text="Pieces you have saved for later. Your wishlist stays in this browser."
        crumbs={[{ label: 'Wishlist' }]}
      />
      <section className="container-page py-10">
        {savedProducts.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <Heart size={48} className="text-antique" />
            <p className="mt-4 font-display text-xl text-ink">Your wishlist is empty</p>
            <p className="mt-2 text-sm text-muted">Tap the heart on any product to save it here.</p>
            <Link to="/shop" className="btn btn-primary mt-6">
              Explore Crafts
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-muted">
                {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'}
              </p>
              <button type="button" onClick={addAllToCart} className="btn btn-outline px-4 py-2">
                Add All to Cart
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {savedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
