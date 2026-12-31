import { useCallback, useEffect, useState } from 'react';

import HomePage from './pages/HomePage';
import DepartmentPage from './pages/DepartmentPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminLoginPage from './pages/AdminLoginPage';
import CustomerAuthPage from './pages/CustomerAuthPage';

import { CartProvider } from './context/CartContext';
import {
  fetchProductBySlug,
  type StoreProduct,
} from './services/productService';
import {
  fetchCurrentAdmin,
  logoutAdmin,
  type AdminUser,
} from './services/adminAuthService';

function AdminRoute() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function checkAdminSession() {
      try {
        const currentAdmin = await fetchCurrentAdmin();

        if (!cancelled) {
          setAdmin(currentAdmin);
        }
      } catch {
        if (!cancelled) {
          setAdmin(null);
        }
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    }

    checkAdminSession();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSuccess = useCallback((signedInAdmin: AdminUser) => {
    setAdmin(signedInAdmin);
  }, []);

  const handleSignOut = useCallback(async () => {
    await logoutAdmin();
    setAdmin(null);
  }, []);

  if (checkingSession) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#f4f7fc',
          color: '#092b62',
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        }}
      >
        <p>Checking administrator session...</p>
      </main>
    );
  }

  if (!admin) {
    return <AdminLoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return <AdminDashboard admin={admin} onSignOut={handleSignOut} />;
}

function AppContent() {
  const path = window.location.pathname
    .replace(/\/+$/, '')
    .toLowerCase();

  const productMatch = path.match(/^\/product\/([^/]+)$/);

  const productSlug = productMatch
    ? decodeURIComponent(productMatch[1])
    : null;

  const [product, setProduct] = useState<StoreProduct | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [productError, setProductError] = useState('');

  useEffect(() => {
    if (!productSlug) {
      setProduct(null);
      setLoadingProduct(false);
      setProductError('');
      return;
    }

    const slug = productSlug;
    let cancelled = false;

    async function loadProduct() {
      setLoadingProduct(true);
      setProductError('');
      setProduct(null);

      try {
        const result = await fetchProductBySlug(slug);

        if (!cancelled) {
          setProduct(result);
        }
      } catch (error) {
        if (!cancelled) {
          setProductError(
            error instanceof Error
              ? error.message
              : 'Unable to load this product.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingProduct(false);
        }
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [productSlug]);

  if (path === '/admin') {
    return <AdminRoute />;
  }

  if (path === '/customer') {
    return <CustomerAuthPage />;
  }

  if (path === '/my-orders') {
    return <CustomerAuthPage ordersOnly />;
  }

  if (path === '/checkout') {
    return <CheckoutPage />;
  }

  if (path === '/cart') {
    return <CartPage />;
  }

  if (path === '/dog' || path === '/dogs') {
    return <DepartmentPage pet="dog" />;
  }

  if (path === '/cat' || path === '/cats') {
    return <DepartmentPage pet="cat" />;
  }

  if (productMatch) {
    if (loadingProduct) {
      return (
        <main
          className="container"
          style={{
            padding: '80px 20px',
            textAlign: 'center',
          }}
        >
          <p>Loading product...</p>
        </main>
      );
    }

    if (productError || !product) {
      return (
        <main
          className="container"
          style={{
            padding: '80px 20px',
            textAlign: 'center',
          }}
        >
          <h1>Product not found</h1>
          <p>
            {productError ||
              'This product may no longer be available.'}
          </p>
          <a href="/">Return to shopping</a>
        </main>
      );
    }

    return <ProductPage product={product} />;
  }

  return <HomePage />;
}

export default function App() {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
}
