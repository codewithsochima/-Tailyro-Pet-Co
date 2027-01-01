
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  LockKeyhole,
  ShoppingBag,
  CheckCircle,
} from 'lucide-react';

import Header from '../components/home/Header';
import Photo from '../components/home/Photo';
import { money, type Pet } from '../data/home';
import { useCart } from '../context/CartContext';
import { createOrder } from '../services/orderService';

export default function CheckoutPage() {
  const { items, cartCount, subtotal, clearCart } = useCart();

  const [query, setQuery] = useState('');

  const [customer, setCustomer] = useState({
    fullName: '',
    email: '',
    phone: '',
    country: '',
    address: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [orderNumber, setOrderNumber] = useState('');

  function updateField(
    field: keyof typeof customer,
    value: string
  ) {
    setCustomer((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setSubmitError('');

    if (items.length === 0) {
      setSubmitError('Your cart is empty.');
      return;
    }

    const itemsWithoutVariant = items.filter(
      ({ product }) => !product.variantId
    );

    if (itemsWithoutVariant.length > 0) {
      setSubmitError(
        'One or more products in your cart are not connected to an available backend variant. Please remove those products and add available products again.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const orderPayload = {
        customerName: customer.fullName.trim(),
        customerEmail: customer.email.trim(),
        customerPhone: customer.phone.trim(),
        country: customer.country.trim(),
        addressLine1: customer.address.trim(),
        addressLine2: customer.apartment.trim() || undefined,
        city: customer.city.trim(),
        state: customer.state.trim(),
        postalCode: customer.postalCode.trim(),
        items: items.map(({ product, quantity }) => {
          const variantId = product.variantId;

          if (!variantId) {
            throw new Error(
              'One or more products in your cart are missing a backend variant. Please remove those products and add available products again.'
            );
          }

          return {
            variantId,
            quantity,
          };
        }),
      };

      const createdOrder = await createOrder(orderPayload);
      const createdOrderNumber = createdOrder.orderNumber || '';

      // Keep the guest proof in this tab for the upcoming payment-start step.
      // It is never placed in the URL or shown on screen.
      if (createdOrder.checkoutAccessToken) {
        window.sessionStorage.setItem(
          `tailyro_checkout_${createdOrder.id}`,
          createdOrder.checkoutAccessToken
        );
      }

      setOrderNumber(createdOrderNumber);
      clearCart();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while submitting your order.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (orderNumber) {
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

        <main className="container checkout-empty">
          <CheckCircle size={52} color="#16803c" />

          <h1>Order received!</h1>

          <p>
            Your order has been created successfully and is awaiting
            review.
          </p>

          <p>
            Order number: <strong>{orderNumber}</strong>
          </p>

          <p>
            Payment has not been taken yet. Your order will remain
            pending until the payment and approval stages are completed.
          </p>

          <a href="/">Continue shopping</a>
        </main>
      </div>
    );
  }

  if (items.length === 0) {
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

        <main className="container checkout-empty">
          <ShoppingBag size={48} />
          <h1>Your cart is empty</h1>
          <p>Add some products before proceeding to checkout.</p>
          <a href="/">Continue shopping</a>
        </main>
      </div>
    );
  }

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

      <main className="container checkout-page">
        <div className="checkout-heading">
          <div>
            <p className="checkout-eyebrow">TAILYRO PET CO.</p>
            <h1>Checkout</h1>
            <p>Enter your delivery information below.</p>
          </div>

          <a href="/cart" className="checkout-back-link">
            <ArrowLeft size={17} />
            Back to cart
          </a>
        </div>

        <div className="checkout-layout">
          <form
            className="checkout-form"
            onSubmit={handleSubmit}
          >
            <section className="checkout-section">
              <h2>Contact information</h2>

              <label>
                Full name
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={customer.fullName}
                  onChange={(event) =>
                    updateField('fullName', event.target.value)
                  }
                  placeholder="Enter your full name"
                />
              </label>

              <label>
                Email address
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={customer.email}
                  onChange={(event) =>
                    updateField('email', event.target.value)
                  }
                  placeholder="you@example.com"
                />
              </label>

              <label>
                Phone number
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  value={customer.phone}
                  onChange={(event) =>
                    updateField('phone', event.target.value)
                  }
                  placeholder="Enter your phone number"
                />
              </label>
            </section>

            <section className="checkout-section">
              <h2>Shipping address</h2>

              <label>
                Country
                <input
                  type="text"
                  required
                  autoComplete="country-name"
                  value={customer.country}
                  onChange={(event) =>
                    updateField('country', event.target.value)
                  }
                  placeholder="Country"
                />
              </label>

              <label>
                Street address
                <input
                  type="text"
                  required
                  autoComplete="street-address"
                  value={customer.address}
                  onChange={(event) =>
                    updateField('address', event.target.value)
                  }
                  placeholder="House number and street name"
                />
              </label>

              <label>
                Apartment, suite or unit (optional)
                <input
                  type="text"
                  value={customer.apartment}
                  onChange={(event) =>
                    updateField('apartment', event.target.value)
                  }
                  placeholder="Apartment, suite or unit"
                />
              </label>

              <div className="checkout-field-row">
                <label>
                  City
                  <input
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={customer.city}
                    onChange={(event) =>
                      updateField('city', event.target.value)
                    }
                    placeholder="City"
                  />
                </label>

                <label>
                  State / Region
                  <input
                    type="text"
                    required
                    autoComplete="address-level1"
                    value={customer.state}
                    onChange={(event) =>
                      updateField('state', event.target.value)
                    }
                    placeholder="State or region"
                  />
                </label>
              </div>

              <label>
                Postal code
                <input
                  type="text"
                  required
                  autoComplete="postal-code"
                  value={customer.postalCode}
                  onChange={(event) =>
                    updateField('postalCode', event.target.value)
                  }
                  placeholder="Postal code"
                />
              </label>
            </section>

            {submitError && (
              <p role="alert" className="checkout-error">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              className="checkout-continue-button"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Submitting order...'
                : 'Continue to order review'}
            </button>

            <p className="checkout-security-note">
              <LockKeyhole size={15} />
              Your delivery information is collected securely.
            </p>
          </form>

          <aside className="checkout-order-summary">
            <h2>Your order</h2>

            <p className="checkout-order-count">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </p>

            {items.map(({ product, quantity }) => (
              <article
                className="checkout-order-item"
                key={product.id}
              >
                <Photo
                  file={product.image}
                  alt={product.name}
                />

                <div>
                  <h3>{product.name}</h3>
                  <p>Quantity: {quantity}</p>
                  <strong>
                    {money(product.price * quantity)}
                  </strong>
                </div>
              </article>
            ))}

            <div className="checkout-order-total">
              <span>Subtotal</span>
              <strong>{money(subtotal)}</strong>
            </div>

            <p className="checkout-shipping-note">
              Shipping costs will be confirmed during the delivery
              and order-review stage.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
