import Photo from './Photo';
import { money, type Product } from '../../data/home';

interface ProductCardProps {
  product: Product;
  onAdd: () => void;
}

export default function ProductCard({
  product,
  onAdd,
}: ProductCardProps) {
  const hasDiscount = product.compareAt > product.price;

  const savings = hasDiscount
    ? Math.round(
        ((product.compareAt - product.price) /
          product.compareAt) *
          100
      )
    : 0;

  return (
    <article className="product-card">
      <div className="product-image">
        {hasDiscount && (
          <span
            className="sale-tag"
            aria-label={`Save ${savings} percent`}
          >
            Save {savings}%
          </span>
        )}

        <a
          href={`/product/${product.id}`}
          aria-label={`View ${product.name}`}
        >
          <Photo file={product.image} alt={product.name} />
        </a>

        <button
          type="button"
          className="quick-add"
          onClick={onAdd}
          aria-label={`Quick add ${product.name} to cart`}
        >
          +
        </button>
      </div>

      <div className="product-details">
        <span className="product-brand">{product.brand}</span>

        <a
          href={`/product/${product.id}`}
          className="product-name"
        >
          {product.name}
        </a>

        <div
          className="price"
          aria-label={`Price ${money(product.price)}${
            hasDiscount
              ? `, was ${money(product.compareAt)}`
              : ''
          }`}
        >
          <strong>{money(product.price)}</strong>

          {hasDiscount && (
            <del>{money(product.compareAt)}</del>
          )}
        </div>

        {hasDiscount && (
          <span className="product-saving">
            You save {money(product.compareAt - product.price)}
          </span>
        )}

        <small className="rewards">
          ✦ Earn rewards on every order
        </small>

        <button
          type="button"
          className="add-button"
          onClick={onAdd}
        >
          Add to Cart
        </button>
      </div>
    </article>
  );
}