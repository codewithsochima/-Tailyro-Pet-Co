
import { useEffect, useState } from 'react';

import HomePage from './pages/HomePage';
import DepartmentPage from './pages/DepartmentPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import AdminDashboard from './pages/AdminDashboard';

import { CartProvider } from './context/CartContext';
import {
  fetchProductBySlug,
  type StoreProduct,
} from './services/productService';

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
    return <AdminDashboard />;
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
