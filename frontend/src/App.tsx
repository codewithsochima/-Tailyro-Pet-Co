import HomePage from './pages/HomePage';
import DepartmentPage from './pages/DepartmentPage';
import ProductPage from './pages/ProductPage';
import { products } from './data/home';

function App() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();

  if (path === '/dog' || path === '/dogs') {
    return <DepartmentPage pet="dog" />;
  }

  if (path === '/cat' || path === '/cats') {
    return <DepartmentPage pet="cat" />;
  }

  const productMatch = path.match(/^\/product\/([^/]+)$/);

  if (productMatch) {
    const product = products.find((item) => item.id === productMatch[1]);

    if (product) {
      return <ProductPage product={product} />;
    }

    return (
      <main className="container product-not-found">
        <h1>Product not found</h1>
        <p>This product may no longer be available.</p>
        <a href="/">Return to Tailyro</a>
      </main>
    );
  }

  return <HomePage />;
}

export default App;