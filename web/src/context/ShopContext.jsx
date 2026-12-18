import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';
import { loadSaved, saveValue } from '../storage';

const MAX_QUANTITY = 10; // the server enforces the same limit per product
const TOAST_DURATION = 3000;

const ShopContext = createContext(null);

export function ShopProvider({ children }) {
  const [cart, setCart] = useState(() => loadSaved('sc_cart', []));
  const [wishlist, setWishlist] = useState(() => loadSaved('sc_wishlist', []));
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // The catalogue comes from the database through the API.
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catalogState, setCatalogState] = useState('loading'); // loading | ready | error

  function loadCatalog() {
    return Promise.all([api('/products?pageSize=100'), api('/categories')])
      .then(([productData, categoryData]) => {
        setProducts(productData.items);
        setCategories(categoryData.categories);
        setCatalogState('ready');
      })
      .catch(() => setCatalogState('error'));
  }

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    saveValue('sc_cart', cart);
  }, [cart]);

  useEffect(() => {
    saveValue('sc_wishlist', wishlist);
  }, [wishlist]);

  function findProduct(id) {
    return products.find((product) => product.id === id);
  }

  function showToast(message, type = 'success') {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((current) => [...current, { id, message, type }]);
    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, TOAST_DURATION);
  }

  function dismissToast(id) {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }

  // The most of one product that can go in the cart: the stock, and at most MAX_QUANTITY.
  function limitFor(product) {
    return Math.min(product.stock, MAX_QUANTITY);
  }

  function addToCart(productId, quantity = 1) {
    const product = findProduct(productId);
    if (!product) return;
    if (product.stock < 1) {
      showToast(`${product.name} is sold out`, 'info');
      return;
    }

    setCart((current) => {
      const limit = limitFor(product);
      const existing = current.find((item) => item.id === productId);
      if (!existing) return [...current, { id: productId, quantity: Math.min(quantity, limit) }];
      return current.map((item) => (item.id === productId ? { ...item, quantity: Math.min(item.quantity + quantity, limit) } : item));
    });
    showToast(`${product.name} added to your cart`);
  }

  function removeFromCart(productId) {
    setCart((current) => current.filter((item) => item.id !== productId));
  }

  function updateQuantity(productId, quantity) {
    const product = findProduct(productId);
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    const limit = product ? limitFor(product) : MAX_QUANTITY;
    setCart((current) => current.map((item) => (item.id === productId ? { ...item, quantity: Math.min(quantity, limit) } : item)));
  }

  function clearCart() {
    setCart([]);
  }

  function toggleWishlist(productId) {
    const product = findProduct(productId);
    if (!product) return;

    if (wishlist.includes(productId)) {
      setWishlist((current) => current.filter((id) => id !== productId));
      showToast(`${product.name} removed from your wishlist`, 'info');
      return;
    }
    setWishlist((current) => [...current, productId]);
    showToast(`${product.name} saved to your wishlist`);
  }

  // Items whose product was hidden or sold out are left out of the cart.
  const cartItems = [];
  if (catalogState === 'ready') {
    for (const item of cart) {
      const product = findProduct(item.id);
      if (!product || product.stock < 1) continue;
      cartItems.push({ id: item.id, quantity: Math.min(item.quantity, limitFor(product)), product });
    }
  }

  let cartCount = 0;
  let cartTotal = 0;
  for (const item of cartItems) {
    cartCount += item.quantity;
    cartTotal += item.quantity * item.product.price;
  }

  const value = {
    products,
    categories,
    catalogState,
    loadCatalog,
    findProduct,
    maxQuantity: MAX_QUANTITY,
    cartItems,
    cartCount,
    cartTotal,
    cartOpen,
    setCartOpen,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    wishlist,
    toggleWishlist,
    toasts,
    showToast,
    dismissToast,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  return useContext(ShopContext);
}
