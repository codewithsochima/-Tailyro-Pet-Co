
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Filter,
  PawPrint,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import Header from '../components/home/Header';
import Photo from '../components/home/Photo';
import { money, type Pet } from '../data/home';
import { fetchProducts, type StoreProduct } from '../services/productService';
import { useCart } from '../context/CartContext';

interface DepartmentPageProps {
  pet: Pet;
}

const departmentContent = {
  dog: {
    title: 'Dog Supplies',
    eyebrow: 'GOOD THINGS FOR YOUR BEST FRIEND',
    intro: 'Everything for happy walks, playful afternoons and cosy nights in.',
    categories: [
      {
        name: 'Food & Treats',
        image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=360&q=80',
        match: 'food',
      },
      {
        name: 'Toys',
        image: 'https://images.unsplash.com/photo-1535294435445-d7249524ef2e?auto=format&fit=crop&w=360&q=80',
        match: 'toy',
      },
      {
        name: 'Beds',
        image: 'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&w=360&q=80',
        match: 'bed',
      },
      {
        name: 'Walking',
        image: 'https://images.unsplash.com/photo-1551717743-49959800b1f6?auto=format&fit=crop&w=360&q=80',
        match: 'walking',
      },
      {
        name: 'Health & Care',
        image: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=360&q=80',
        match: 'care',
      },
      {
        name: 'Accessories',
        image: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=360&q=80',
        match: 'accessories',
      },
    ],
    promoTitle: 'Make every day their favourite day.',
    promoText:
      'Discover thoughtful picks for playtime, downtime and everything in between.',
    promoImage:
      'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=1200&q=85',
  },

  cat: {
    title: 'Cat Supplies',
    eyebrow: 'LITTLE THINGS. BIG PURRS.',
    intro:
      'Comforts, playtime favourites and everyday essentials for your curious companion.',
    categories: [
      {
        name: 'Food & Treats',
        image: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=360&q=80',
        match: 'food',
      },
      {
        name: 'Toys',
        image: 'https://images.unsplash.com/photo-1513360371669-4adf3dd7dff8?auto=format&fit=crop&w=360&q=80',
        match: 'toy',
      },
      {
        name: 'Scratchers',
        image: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=360&q=80',
        match: 'scratch',
      },
      {
        name: 'Beds & Blankets',
        image: 'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=360&q=80',
        match: 'bed',
      },
      {
        name: 'Litter',
        image: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=360&q=80',
        match: 'litter',
      },
      {
        name: 'Accessories',
        image: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=360&q=80',
        match: 'accessories',
      },
    ],
    promoTitle: 'A little more comfort. A lot more purring.',
    promoText:
      'Find cosy corners, curious playthings and lovely everyday essentials.',
    promoImage:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1200&q=85',
  },
} as const;

function matchesCategory(product: StoreProduct, category: string) {
  if (category === 'all') return true;

  const name = product.name.toLowerCase();

  if (category === 'food') return /food|treat/.test(name);
  if (category === 'toy') return /toy|wand/.test(name);
  if (category === 'bed') return /bed|blanket/.test(name);
  if (category === 'scratch') return /scratch/.test(name);
  if (category === 'walking') return /walk|leash|collar/.test(name);
  if (category === 'care') return /care|health|flea|tick|shampoo/.test(name);
  if (category === 'litter') return /litter/.test(name);

  return /accessor/.test(name);
}

export default function DepartmentPage({
  pet,
}: DepartmentPageProps) {
  const content = departmentContent[pet];

  const { cartCount, addToCart } = useCart();

  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('featured');
  const [saleOnly, setSaleOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState('any');
  const [showFilters, setShowFilters] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        setLoading(true);
        setError('');

        const result = await fetchProducts();

        if (!cancelled) {
          setProducts(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load products. Please try again.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const departmentProducts = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    const result = products.filter((product) => {
      if (product.pet !== pet) return false;
      if (!matchesCategory(product, category)) return false;

      if (saleOnly && product.compareAt <= product.price) {
        return false;
      }

      if (
        maxPrice !== 'any' &&
        product.price > Number(maxPrice)
      ) {
        return false;
      }

      return (
        !normalized ||
        `${product.name} ${product.brand}`
          .toLowerCase()
          .includes(normalized)
      );
    });

    if (sort === 'price-low') {
      result.sort((a, b) => a.price - b.price);
    }

    if (sort === 'price-high') {
      result.sort((a, b) => b.price - a.price);
    }

    if (sort === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (sort === 'savings') {
      result.sort(
        (a, b) =>
          b.compareAt -
          b.price -
          (a.compareAt - a.price)
      );
    }

    return result;
  }, [products, pet, category, query, saleOnly, maxPrice, sort]);

  const handleAddToCart = (product: StoreProduct) => {
    if (!product.variantId) {
      setNotice('This product is not currently available.');
      return;
    }

    addToCart(product);
    setNotice(`${product.name} added to your cart`);

    window.setTimeout(() => {
      setNotice('');
    }, 2400);
  };

  const resetFilters = () => {
    setCategory('all');
    setSaleOnly(false);
    setMaxPrice('any');
    setQuery('');
  };

  return (
    <div className="app-shell department-page">
      <Header
        query={query}
        onQuery={setQuery}
        cart={cartCount}
        onPet={(next) => {
          window.location.assign(next ? `/${next}` : '/');
        }}
      />

      <main>
        <div className="department-breadcrumb container">
          <a href="/">Home</a>
          <ChevronRight size={14} />
          <span>{content.title}</span>
        </div>

        <section className="department-intro container">
          <div>
            <span className="department-eyebrow">
              <PawPrint size={15} />
              {content.eyebrow}
            </span>

            <h1>{content.title}</h1>
            <p>{content.intro}</p>
          </div>

          <span className="department-count">
            {loading ? 'Loading products...' : `${departmentProducts.length} products`}
          </span>
        </section>

        <section
          className="department-categories container"
          aria-label={`${content.title} categories`}
        >
          <div className="department-section-heading">
            <h2>Shop by category</h2>
            <span>Find just what they need</span>
          </div>

          <div className="department-category-track">
            <button
              className={`department-category${
                category === 'all' ? ' is-active' : ''
              }`}
              onClick={() => setCategory('all')}
              type="button"
            >
              <span className="department-category-image category-all">
                <PawPrint />
              </span>
              <b>Shop all</b>
            </button>

            {content.categories.map((item) => (
              <button
                className={`department-category${
                  category === item.match ? ' is-active' : ''
                }`}
                key={item.name}
                onClick={() => setCategory(item.match)}
                type="button"
              >
                <span className="department-category-image">
                  <img src={item.image} alt="" loading="lazy" />
                </span>
                <b>{item.name}</b>
              </button>
            ))}
          </div>
        </section>

        <section className="department-promo container">
          <img src={content.promoImage} alt="" />

          <div className="department-promo-copy">
            <span>THE TAILYRO EDIT</span>
            <h2>{content.promoTitle}</h2>
            <p>{content.promoText}</p>

            <button
              type="button"
              onClick={() => {
                setCategory('all');
                document
                  .getElementById('department-products')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Explore favourites
              <ArrowRight size={16} />
            </button>
          </div>
        </section>

        <section
          className="department-shopping container"
          id="department-products"
        >
          <div className="department-section-heading results-heading">
            <div>
              <span className="department-eyebrow">MADE FOR THEM</span>

              <h2>
                {category === 'all'
                  ? `All ${pet === 'dog' ? 'dog' : 'cat'} favourites`
                  : content.categories.find(
                      (item) => item.match === category
                    )?.name ?? 'Shop favourites'}
              </h2>
            </div>

            <span>{departmentProducts.length} results</span>
          </div>

          <div className="department-toolbar">
            <button
              type="button"
              className="filter-toggle"
              onClick={() => setShowFilters((open) => !open)}
            >
              <SlidersHorizontal size={17} />
              Filters
              <ChevronDown size={15} />
            </button>

            <label className="sort-control">
              Sort by

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name</option>
                <option value="savings">Biggest savings</option>
              </select>
            </label>
          </div>

          <div
            className={`department-results-layout${
              showFilters ? ' filters-open' : ''
            }`}
          >
            {showFilters && (
              <aside className="department-filter-panel">
                <div className="filter-panel-heading">
                  <b>Filter products</b>

                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    aria-label="Close filters"
                  >
                    <X size={17} />
                  </button>
                </div>

                <div className="filter-group">
                  <b>Category</b>

                  <label>
                    <input
                      type="radio"
                      checked={category === 'all'}
                      onChange={() => setCategory('all')}
                    />
                    All categories
                  </label>

                  {content.categories.map((item) => (
                    <label key={item.match}>
                      <input
                        type="radio"
                        checked={category === item.match}
                        onChange={() => setCategory(item.match)}
                      />
                      {item.name}
                    </label>
                  ))}
                </div>

                <div className="filter-group">
                  <b>Price</b>

                  <select
                    value={maxPrice}
                    onChange={(event) =>
                      setMaxPrice(event.target.value)
                    }
                  >
                    <option value="any">Any price</option>
                    <option value="10">Under $10</option>
                    <option value="20">Under $20</option>
                    <option value="30">Under $30</option>
                  </select>
                </div>

                <div className="filter-group">
                  <label className="sale-filter">
                    <input
                      type="checkbox"
                      checked={saleOnly}
                      onChange={(event) =>
                        setSaleOnly(event.target.checked)
                      }
                    />
                    On sale
                  </label>
                </div>

                <button
                  className="clear-filters"
                  type="button"
                  onClick={resetFilters}
                >
                  Clear all filters
                </button>
              </aside>
            )}

            <div className="department-product-grid">
              {loading && (
                <div className="department-empty">
                  <p>Loading products...</p>
                </div>
              )}

              {!loading && error && (
                <div className="department-empty">
                  <h3>Unable to load products</h3>
                  <p>{error}</p>
                </div>
              )}

              {!loading &&
                !error &&
                departmentProducts.map((product) => {
                  const saving = product.compareAt - product.price;

                  const percent =
                    saving > 0
                      ? Math.round(
                          (saving / product.compareAt) * 100
                        )
                      : 0;

                  return (
                    <article
                      className="department-product-card"
                      key={product.id}
                    >
                      <div className="department-product-photo">
                        {saving > 0 && (
                          <span className="department-sale-badge">
                            Save {percent}%
                          </span>
                        )}

                        <a
                          href={`/product/${product.id}`}
                          aria-label={`View ${product.name}`}
                        >
                          <Photo
                            file={product.image}
                            alt={product.name}
                          />
                        </a>

                        <button
                          type="button"
                          className="department-quick-add"
                          onClick={() => handleAddToCart(product)}
                          aria-label={`Add ${product.name} to cart`}
                          disabled={!product.variantId}
                        >
                          +
                        </button>
                      </div>

                      <div className="department-product-info">
                        <span className="department-product-brand">
                          {product.brand}
                        </span>

                        <h3>
                          <a href={`/product/${product.id}`}>
                            {product.name}
                          </a>
                        </h3>

                        <div className="department-product-price">
                          <strong>{money(product.price)}</strong>

                          {saving > 0 && (
                            <del>{money(product.compareAt)}</del>
                          )}
                        </div>

                        {saving > 0 && (
                          <span className="department-saving">
                            You save {money(saving)}
                          </span>
                        )}

                        <span className="department-product-note">
                          ✦ A thoughtful Tailyro find
                        </span>

                        <button
                          type="button"
                          className="department-add-button"
                          onClick={() => handleAddToCart(product)}
                          disabled={!product.variantId}
                        >
                          Add to Cart
                        </button>
                      </div>
                    </article>
                  );
                })}

              {!loading && !error && departmentProducts.length === 0 && (
                <div className="department-empty">
                  <Filter size={28} />
                  <h3>No products found</h3>
                  <p>
                    {products.length === 0
                      ? 'There are currently no published products available.'
                      : 'Try changing your search or filters.'}
                  </p>

                  <button type="button" onClick={resetFilters}>
                    Clear filters
                  </button>
                </div>
              )}
            </div>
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
