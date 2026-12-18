import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import CartDrawer from './components/CartDrawer';
import Footer from './components/Footer';
import Header from './components/Header';
import Toasts from './components/Toasts';
import About from './pages/About';
import Account from './pages/Account';
import { Login, Register } from './pages/Auth';
import { ArtisanList, ArtisanProfile } from './pages/Artisans';
import { Article, BlogList } from './pages/Blog';
import Checkout from './pages/Checkout';
import Contact from './pages/Contact';
import Credits from './pages/Credits';
import Home from './pages/Home';
import { Categories, HelpPage } from './pages/InfoPages';
import NotFound from './pages/NotFound';
import OrderReceipt from './pages/OrderReceipt';
import ProductDetail from './pages/ProductDetail';
import Shop from './pages/Shop';
import Wishlist from './pages/Wishlist';

// The admin area is loaded only when an administrator opens it, so shoppers never download Chart.js.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const AdminMembers = lazy(() => import('./pages/admin/Members'));
const AdminAudit = lazy(() => import('./pages/admin/Audit'));

// New pages start at the top; links with a #section scroll to that section instead.
function ScrollOnNavigate() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const target = document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollOnNavigate />
      <Header />
      <main className="flex-1">
        <Suspense fallback={<p className="container-page py-20 text-center text-muted">Loading…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/account" element={<Account />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/orders/:id" element={<OrderReceipt />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="members" element={<AdminMembers />} />
            <Route path="audit" element={<AdminAudit />} />
          </Route>
          <Route path="/artisans" element={<ArtisanList />} />
          <Route path="/artisans/:id" element={<ArtisanProfile />} />
          <Route path="/about" element={<About />} />
          <Route path="/blog" element={<BlogList />} />
          <Route path="/blog/:slug" element={<Article />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="/help/:slug" element={<HelpPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <Toasts />
    </div>
  );
}
