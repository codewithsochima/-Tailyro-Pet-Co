
import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
} from 'lucide-react';

import Header from '../components/home/Header';
import Photo from '../components/home/Photo';
import { money, products, type Product } from '../data/home';
import { useCart, type CartProduct } from '../context/CartContext';

interface ProductPageProps {
  product: Product & {
    variantId?: string;
    stockQuantity?: number;
  };
}

export default function ProductPage({ product }: ProductPageProps) {
  const { cartCount, addToCart } = useCart();

  const [query, setQuery] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState('');

  const relatedProducts = useMemo(
    () =>
      products
        .filter(
          (item) =>
            item.pet === product.pet && item.id !== product.id
        )
        .slice(0, 4),
    [product]
  );

  const discount = product.compareAt > product.price;

  const maxQuantity = product.stockQuantity;

  const handleAddToCart = () => {
    if (!product.variantId) {
      setNotice('This product is not yet available for ordering.');
      window.setTimeout(() => setNotice(''), 2500);
      return;
    }

    if (
      typeof maxQuantity === 'number' &&
      quantity > maxQuantity
    ) {
      setNotice(`Only ${maxQuantity} available.`);
      window.setTimeout(() => setNotice(''), 2500);
      return;
    }

    addToCart(product as CartProduct, quantity);

    setNotice(`${quantity} × ${product.name} added to cart`);

    window.setTimeout(() => setNotice(''), 2500);
  };

  return (
    <div className="app-shell product-page">
      <Header
        query={query}
        onQuery={setQuery}
        cart={cartCount}
        onPet={(pet) =>
          window.location.assign(pet ? `/${pet}` : '/')
        }
      />

      <main className="container">
        <div className="department-breadcrumb">
          <a href="/">Home</a>
          <ChevronRight size={14} />
          <a href={`/${product.pet}`}>
            {product.pet === 'dog' ? 'Dog' : 'Cat'}
          </a>
          <ChevronRight size={14} />
          <span>{product.name}</span>
        </div>

        <section className="product-detail-layout">
          <div className="product-detail-image">
            {discount && (
              <span className="department-sale-badge">
                On Sale
              </span>
            )}

            <Photo file={product.image} alt={product.name} />
          </div>

          <div className="product-detail-info">
            <span className="product-detail-brand">
              {product.brand}
            </span>

            <h1>{product.name}</h1>

            <div className="product-detail-price">
              <strong>{money(product.price)}</strong>
              {discount && <del>{money(product.compareAt)}</del>}
            </div>

            {discount && (
              <p className="product-detail-saving">
                You save {money(product.compareAt - product.price)}
              </p>
            )}

            <p className="product-detail-description">
              A thoughtful everyday essential for your {product.pet}.
              Discover comfort, quality and practical design with this
              Tailyro Pet Co. favourite.
            </p>

            <div className="product-detail-delivery">
              <Truck size={20} />
              <span>
                Delivery information available at checkout.
              </span>
            </div>

            <div className="product-detail-quantity">
              <span>Quantity</span>

              <div>
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() =>
                    setQuantity((value) => Math.max(1, value - 1))
                  }
                >
                  <Minus size={16} />
                </button>

                <strong>{quantity}</strong>

                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={
                    typeof maxQuantity === 'number' &&
                    quantity >= maxQuantity
                  }
                  onClick={() =>
                    setQuantity((value) =>
                      typeof maxQuantity === 'number'
                        ? Math.min(maxQuantity, value + 1)
                        : value + 1
                    )
                  }
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <button
              className="product-detail-add"
              type="button"
              onClick={handleAddToCart}
              disabled={!product.variantId}
            >
              <ShoppingBag size={19} />
              Add to Cart
            </button>

            <p className="product-detail-note">
              ✦ A thoughtful Tailyro find for your favourite companion.
            </p>
          </div>
        </section>

        <section className="product-related">
          <div className="department-section-heading">
            <h2>You may also like</h2>
            <span>More favourites to explore</span>
          </div>

          <div className="department-product-grid">
            {relatedProducts.map((item) => (
              <article
                className="department-product-card"
                key={item.id}
              >
                <a
                  className="department-product-photo"
                  href={`/product/${item.id}`}
                >
                  <Photo file={item.image} alt={item.name} />
                </a>

                <div className="department-product-info">
                  <span className="department-product-brand">
                    {item.brand}
                  </span>

                  <h3>
                    <a href={`/product/${item.id}`}>
                      {item.name}
                    </a>
                  </h3>

                  <div className="department-product-price">
                    <strong>{money(item.price)}</strong>

                    {item.compareAt > item.price && (
                      <del>{money(item.compareAt)}</del>
                    )}
                  </div>

                  <a
                    className="department-add-button product-view-link"
                    href={`/product/${item.id}`}
                  >
                    View Product
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
