import HomePage from './pages/HomePage';
import DepartmentPage from './pages/DepartmentPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';

import { CartProvider } from './context/CartContext';
import { products } from './data/home';

function AppContent() {
  const path = window.location.pathname
    .replace(/\/+$/, '')
    .toLowerCase();

  if (path === '/cart') {
    return <CartPage />;
  }

  if (path === '/dog' || path === '/dogs') {
    return <DepartmentPage pet="dog" />;
  }

  if (path === '/cat' || path === '/cats') {
    return <DepartmentPage pet="cat" />;
  }

  const productMatch = path.match(/^\/product\/([^/]+)$/);

  if (productMatch) {
    const product = products.find(
      (item) => item.id === decodeURIComponent(productMatch[1])
    );

    if (!product) {
      return (
        <main className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
          <h1>Product not found</h1>
          <p>This product may no longer be available.</p>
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