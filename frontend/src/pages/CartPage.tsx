
import { useState } from 'react';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';

import Header from '../components/home/Header';
import Photo from '../components/home/Photo';
import { money, type Pet } from '../data/home';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const {
    items,
    cartCount,
    subtotal,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const [query, setQuery] = useState('');

  return (
    <div className="app-shell">
      <Header
        query={query}
        onQuery={setQuery}
        cart={cartCount}
        onPet={(pet?: Pet) => {
          window.location.href = pet ? `/${pet}` : '/';
        }}
      />

      <main className="container shopping-cart-page">
        <div className="shopping-cart-heading">
          <div>
            <p className="shopping-cart-eyebrow">TAILYRO PET CO.</p>
            <h1>Your Shopping Cart</h1>
            <p>
              {cartCount} {cartCount === 1 ? 'item' : 'items'} in your cart
            </p>
          </div>

          <a href="/" className="shopping-continue-link">
            <ArrowLeft size={17} />
            Continue shopping
          </a>
        </div>

        {items.length === 0 ? (
          <section className="shopping-cart-empty">
            <ShoppingBag size={48} strokeWidth={1.5} />
            <h2>Your cart is empty</h2>
            <p>
              You haven't added anything to your shopping cart yet.
            </p>
            <a href="/" className="shopping-cart-shop-button">
              Start shopping
            </a>
          </section>
        ) : (
          <div className="shopping-cart-layout">
            <section className="shopping-cart-items">
              <div className="shopping-cart-items-heading">
                <h2>Cart items</h2>
                <span>{cartCount} items</span>
              </div>

              {items.map(({ product, quantity }) => (
                <article
                  className="shopping-cart-item"
                  key={product.id}
                >
                  <a
                    href={`/product/${product.id}`}
                    className="shopping-cart-product-image"
                  >
                    <Photo
                      file={product.image}
                      alt={product.name}
                    />
                  </a>

                  <div className="shopping-cart-product-info">
                    <span className="shopping-cart-brand">
                      {product.brand}
                    </span>

                    <h3>
                      <a href={`/product/${product.id}`}>
                        {product.name}
                      </a>
                    </h3>

                    <strong className="shopping-cart-unit-price">
                      {money(product.price)}
                    </strong>

                    <div className="shopping-cart-item-actions">
                      <div className="shopping-cart-quantity">
                        <button
                          type="button"
                          aria-label={`Decrease ${product.name} quantity`}
                          onClick={() =>
                            updateQuantity(product.id, quantity - 1)
                          }
                        >
                          <Minus size={15} />
                        </button>

                        <span>{quantity}</span>

                        <button
                          type="button"
                          aria-label={`Increase ${product.name} quantity`}
                          onClick={() =>
                            updateQuantity(product.id, quantity + 1)
                          }
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="shopping-cart-remove"
                        onClick={() => removeFromCart(product.id)}
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    </div>
                  </div>

                  <strong className="shopping-cart-line-total">
                    {money(product.price * quantity)}
                  </strong>
                </article>
              ))}
            </section>

            <aside className="shopping-cart-summary">
              <h2>Order summary</h2>

              <div className="shopping-cart-summary-row">
                <span>Items ({cartCount})</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <div className="shopping-cart-summary-row">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="shopping-cart-summary-total">
                <span>Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <button
                type="button"
                className="shopping-cart-checkout"
                onClick={() => {
                  window.location.href = '/checkout';
                }}
              >
                Proceed to Checkout
              </button>

              <p className="shopping-cart-secure-note">
                Shipping and final order costs will be confirmed at checkout.
              </p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
