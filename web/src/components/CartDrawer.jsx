import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, X } from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { formatPrice } from '../format';
import { SHIPPING } from '../data/content';
import QuantityStepper from './QuantityStepper';

export default function CartDrawer() {
  const { cartItems, cartTotal, cartOpen, setCartOpen, updateQuantity, removeFromCart, maxQuantity } = useShop();
  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!cartOpen) return undefined;

    // Remember what opened the cart so focus can go back there when it closes.
    const opener = document.activeElement;
    closeButtonRef.current.focus();

    function handleKey(event) {
      if (event.key === 'Escape') {
        setCartOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;

      // Keep Tab inside the cart while it is open.
      const focusable = drawerRef.current.querySelectorAll('a[href], button:not([disabled])');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [cartOpen, setCartOpen]);

  function goTo(path) {
    setCartOpen(false);
    navigate(path);
  }

  const amountToFreeShipping = SHIPPING.freeFrom - cartTotal;

  return (
    <div className={`fixed inset-0 z-50 ${cartOpen ? '' : 'pointer-events-none'}`} aria-hidden={!cartOpen} inert={!cartOpen}>
      <div
        onClick={() => setCartOpen(false)}
        className={`absolute inset-0 bg-ink/50 transition-opacity duration-300 ${cartOpen ? 'opacity-100' : 'opacity-0'}`}
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute top-0 right-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ${cartOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-beige px-6 py-4">
          <h2 className="text-xl font-bold">Your Cart</h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setCartOpen(false)}
            className="icon-btn"
            aria-label="Close cart"
          >
            <X size={22} />
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <ShoppingBag size={48} className="text-antique" />
            <p className="font-display text-lg text-ink">Your cart is empty</p>
            <p className="text-sm text-muted">Find something handmade to bring home.</p>
            <button type="button" onClick={() => goTo('/shop')} className="btn btn-primary">
              Start Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="bg-ivory px-6 py-3 text-xs text-cocoa">
              {amountToFreeShipping > 0
                ? `Add ${formatPrice(amountToFreeShipping)} more for free standard delivery.`
                : 'Your order qualifies for free standard delivery.'}
            </div>

            <ul className="flex-1 divide-y divide-beige overflow-y-auto px-6">
              {cartItems.map(({ id, quantity, product }) => (
                <li key={id} className="flex gap-4 py-4">
                  <Link
                    to={`/product/${id}`}
                    onClick={() => setCartOpen(false)}
                    className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-ivory"
                  >
                    <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${id}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-medium text-ink hover:text-maroon"
                      >
                        {product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(id)}
                        aria-label={`Remove ${product.name} from cart`}
                        className="-mt-3 -mr-3 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-muted hover:text-maroon"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-sm text-muted">{formatPrice(product.price)}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QuantityStepper
                        small
                        value={quantity}
                        label={product.name}
                        max={Math.min(product.stock, maxQuantity)}
                        onChange={(next) => updateQuantity(id, next)}
                      />
                      <span className="font-semibold text-maroon">{formatPrice(product.price * quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="space-y-3 border-t border-beige bg-white px-6 py-5">
              <div className="flex justify-between text-ink">
                <span>Subtotal</span>
                <span className="font-semibold">{formatPrice(cartTotal)}</span>
              </div>
              <p className="text-xs text-muted">Delivery is calculated at checkout.</p>
              <button type="button" onClick={() => goTo('/checkout')} className="btn btn-primary w-full py-3">
                Checkout
              </button>
              <button type="button" onClick={() => setCartOpen(false)} className="btn btn-outline w-full">
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
