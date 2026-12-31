
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  MessageCircle,
  PackageCheck,
  PawPrint,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';

import Header from '../components/home/Header';
import ProductCard from '../components/home/ProductCard';
import { type Pet } from '../data/home';
import { useCart } from '../context/CartContext';
import {
  fetchProducts,
  type StoreProduct,
} from '../services/productService';

const categories: {
  name: string;
  image: string;
  featured?: boolean;
  promo?: boolean;
}[] = [
  {
    name: 'Dog Food',
    image:
      'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=900&q=85',
    featured: true,
  },
  {
    name: 'Dog Flea & Tick',
    image:
      'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=1400&q=90',
    promo: true,
  },
  {
    name: 'Dog Treats',
    image:
      'https://images.unsplash.com/photo-1741942732341-d1ec386afd68?auto=format&fit=crop&fm=jpg&ixid=NHwxMjA3fDA%3D&ixlib=rb-4.1.0&q=60&w=3000',
  },
  {
    name: 'Cat Food',
    image:
      'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=700&q=85',
  },
  {
    name: 'Cat Litter',
    image:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=700&q=85',
  },
  {
    name: 'Deals',
    image:
      'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?auto=format&fit=crop&w=700&q=85',
  },
];

const petTypes: {
  name: string;
  type: Pet | 'pet-parent';
  image: string;
}[] = [
  {
    name: 'Dogs',
    type: 'dog',
    image:
      'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Puppies',
    type: 'dog',
    image:
      'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Dog food & treats',
    type: 'dog',
    image:
      'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Dog toys & essentials',
    type: 'dog',
    image:
      'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Cats',
    type: 'cat',
    image:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Kittens',
    type: 'cat',
    image:
      'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Cat food & essentials',
    type: 'cat',
    image:
      'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=800&q=85',
  },
  {
    name: 'Pet parent gifts',
    type: 'pet-parent',
    image:
      'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=800&q=85',
  },
];

const gifts = [
  {
    name: 'Holiday pajamas',
    image:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=700&q=85',
    featured: true,
  },
  {
    name: 'Pet accessories',
    image:
      'https://images.unsplash.com/photo-1513883049090-d0b7439799bf?auto=format&fit=crop&w=600&q=85',
  },
  {
    name: 'Shop all gifts',
    image:
      'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=600&q=85',
  },
  {
    name: 'Dog gifts',
    image:
      'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=85',
  },
  {
    name: 'Cat gifts',
    image:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=85',
  },
  {
    name: 'Gifts for pet parents',
    image:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=700&q=85',
  },
  {
    name: 'Gift inspiration',
    image:
      'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=700&q=85',
  },
  {
    name: 'Tailyro gift cards',
    image:
      'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=700&q=85',
  },
];

interface SectionHeadingProps {
  children: string;
  link?: string;
  linkTarget?: string;
}

function SectionHeading({
  children,
  link,
  linkTarget = '#products',
}: SectionHeadingProps) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      {link && (
        <a href={linkTarget}>
          {link} <span>→</span>
        </a>
      )}
    </div>
  );
}

export default function HomePage() {
  const { cartCount, addToCart: addProductToCart } = useCart();

  const [notice, setNotice] = useState('');
  const [activePetChoice, setActivePetChoice] = useState('All pets');
  const [activePetFilter, setActivePetFilter] = useState<Pet | null>(null);
  const [query, setQuery] = useState('');

  const [catalogueProducts, setCatalogueProducts] = useState<
    StoreProduct[]
  >([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');

  const productRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;

    async function loadCatalogue() {
      try {
        setProductsLoading(true);
        setProductsError('');

        const result = await fetchProducts();

        if (mounted) {
          setCatalogueProducts(result);
        }
      } catch (error) {
        if (mounted) {
          setProductsError(
            error instanceof Error
              ? error.message
              : 'Unable to load products right now.'
          );
        }
      } finally {
        if (mounted) {
          setProductsLoading(false);
        }
      }
    }

    loadCatalogue();

    return () => {
      mounted = false;
    };
  }, []);

  const scrollProductsForward = () => {
    const row = productRowRef.current;

    if (row) {
      row.scrollBy({
        left: row.clientWidth * 0.82,
        behavior: 'smooth',
      });
    }
  };

  const displayedProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return catalogueProducts.filter((product) => {
      const matchesPet =
        activePetFilter === null || product.pet === activePetFilter;

      const matchesSearch =
        normalizedQuery.length === 0 ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.brand.toLowerCase().includes(normalizedQuery);

      return matchesPet && matchesSearch;
    });
  }, [catalogueProducts, activePetFilter, query]);

  const handleAddToCart = (product: StoreProduct) => {
    addProductToCart(product);

    setNotice(`${product.name} added to your cart`);

    window.setTimeout(() => {
      setNotice('');
    }, 2600);
  };

  const selectPet = (name: string, type: Pet | 'pet-parent') => {
    setActivePetChoice(name);
    setActivePetFilter(type === 'pet-parent' ? null : type);
  };

  const selectPetFromHeader = (pet?: Pet) => {
    if (!pet) {
      setActivePetFilter(null);
      setActivePetChoice('All pets');
      return;
    }

    const name = pet === 'cat' ? 'Cats' : 'Dogs';

    setActivePetChoice(name);
    setActivePetFilter(pet);
  };

  return (
    <div className="app-shell">
      <Header
        query={query}
        onQuery={setQuery}
        cart={cartCount}
        onPet={selectPetFromHeader}
      />

      <main>
        <section className="hero container" aria-label="Tailyro seasonal deals">
          <div className="hero-deal-banner">
            <div className="hero-pet hero-pet-left">
              <img
                src="https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=90"
                alt="Cat relaxing beside its favourite things"
              />
            </div>

            <div className="hero-promo-copy">
              <span className="hero-deal-label">TAILYRO SEASONAL DEALS</span>
              <p className="hero-up-to">Selected favourites</p>
              <h1>
                UP TO <em>50% OFF</em>
              </h1>
              <p className="hero-deal-description">
                More ways to spoil the dogs and cats you love.
              </p>
              <a className="primary-button" href="#products">
                Shop deals <ArrowRight size={16} />
              </a>
            </div>

            <div className="hero-pet hero-pet-right">
              <img
                src="https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=1100&q=90"
                alt="Happy dog ready for a treat"
              />
            </div>

            <div className="hero-ribbon">
              LOVE THEM <span>•</span> SPOIL THEM <span>•</span> TAILYRO
            </div>
          </div>
        </section>

        <section className="welcome container">
          <div className="welcome-intro">
            <div className="welcome-icon">
              <PawPrint />
            </div>
            <div>
              <strong>Hey, friend!</strong>
              <small>Good things for your best friend.</small>
            </div>
            <a href="#account" className="sign-button">
              Sign in
            </a>
          </div>

          <div className="welcome-offer">
            <span className="offer-icon">
              <PackageCheck />
            </span>
            <div>
              <b>Everyday essentials</b>
              <small>Find the things they need.</small>
            </div>
            <ArrowRight />
          </div>

          <div className="welcome-offer">
            <span className="offer-icon">
              <ShieldCheck />
            </span>
            <div>
              <b>Something special</b>
              <small>Discover their next favourite.</small>
            </div>
            <ArrowRight />
          </div>
        </section>

        <section className="container deals-section" id="deals">
          <SectionHeading>Today’s best deals</SectionHeading>

          <div className="deal-tiles">
            <a href="#products" className="deal-tile deal-tile-play">
              <img
                src="https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1000&q=88"
                alt="Dog enjoying playtime with a toy"
                loading="lazy"
              />
              <span className="deal-tile-copy">
                <b>Save on playtime</b>
                <small>Toys and more for curious pets</small>
                <em>Shop toys <ArrowRight size={14} /></em>
              </span>
            </a>

            <a href="#products" className="deal-tile deal-tile-favourites">
              <img
                src="https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=1000&q=88"
                alt="Happy dog ready for everyday essentials"
                loading="lazy"
              />
              <span className="deal-tile-copy">
                <b>Everyday favourites</b>
                <small>Discover selected Tailyro deals</small>
                <em>Shop favourites <ArrowRight size={14} /></em>
              </span>
            </a>

            <a href="#categories" className="deal-tile deal-tile-food">
              <img
                src="https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=1000&q=88"
                alt="Pet food served in a bowl"
                loading="lazy"
              />
              <span className="deal-tile-copy">
                <b>Food deals</b>
                <small>Good things for mealtime</small>
                <em>Explore food <ArrowRight size={14} /></em>
              </span>
            </a>
          </div>
        </section>

        <section className="container categories-section" id="categories">
          <SectionHeading>Explore popular categories</SectionHeading>

          <div className="category-grid">
            {categories.map((category) => (
              <a
                href="#products"
                className={`category-card${category.featured ? ' category-feature' : ''}${category.name === 'Deals' ? ' category-deals' : ''}${category.promo ? ' category-promo' : ''}`}
                key={category.name}
              >
                <img
                  src={category.image}
                  alt={category.name}
                  loading="lazy"
                />
                {category.promo ? (
                  <span className="category-promo-copy">
                    <b>Everyday essentials</b>
                    <small>Explore dog flea &amp; tick care</small>
                  </span>
                ) : (
                  <span>{category.name}</span>
                )}
              </a>
            ))}
          </div>
        </section>

        <section className="container pet-section">
          <SectionHeading>Shop all pets, friends &amp; more</SectionHeading>

          <div className="pet-photo-grid">
            {petTypes.map((pet) => (
              <button
                type="button"
                onClick={() => selectPet(pet.name, pet.type)}
                className={`pet-photo-card${activePetChoice === pet.name ? ' selected' : ''}`}
                key={pet.name}
                aria-label={`Shop ${pet.name}`}
                aria-pressed={activePetChoice === pet.name}
              >
                <img src={pet.image} alt={pet.name} loading="lazy" />
                <span>{pet.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="container gifts-section" id="gifts">
          <SectionHeading link="Shop the holiday collection" linkTarget="#gifts">
            Spread holiday cheer
          </SectionHeading>

          <div className="gift-grid">
            {gifts.map((gift) => (
              <a
                className={`gift-card${gift.featured ? ' gift-feature' : ''}`}
                href="#products"
                key={gift.name}
              >
                <img src={gift.image} alt={gift.name} loading="lazy" />
                <span>{gift.name}</span>
              </a>
            ))}
          </div>
        </section>

        <section className="container products-section" id="products">
          <SectionHeading link="Shop all Tailyro favourites">
            Perfectly priced Tailyro gifts
          </SectionHeading>

          {query.trim() && (
            <p className="search-result">
              Showing results for “{query}”
              <button type="button" onClick={() => setQuery('')}>
                Clear search
              </button>
            </p>
          )}

          <div className="product-carousel">
            <div className="product-row" ref={productRowRef}>
              {displayedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={() => handleAddToCart(product)}
                />
              ))}
            </div>

            {displayedProducts.length > 5 && (
              <button
                type="button"
                className="product-carousel-next"
                onClick={scrollProductsForward}
                aria-label="Show more Tailyro favourites"
              >
                <ChevronRight size={23} />
              </button>
            )}
          </div>

          {productsLoading && (
            <p className="search-result" role="status">
              Loading Tailyro products...
            </p>
          )}

          {!productsLoading && productsError && (
            <p className="search-result" role="alert">
              {productsError}
            </p>
          )}

          {!productsLoading &&
            !productsError &&
            displayedProducts.length === 0 && (
              <p className="search-result" role="status">
                {catalogueProducts.length === 0
                  ? 'No products are currently available. Please check back soon.'
                  : 'No products match that search. Try another search or clear your search.'}
                {query.trim() && (
                  <button type="button" onClick={() => setQuery('')}>
                    Clear search
                  </button>
                )}
              </p>
            )}

          {activePetFilter !== null && (
            <p className="search-result">
              Showing {activePetFilter === 'dog' ? 'dog' : 'cat'} products.
              <button
                type="button"
                onClick={() => {
                  setActivePetFilter(null);
                  setActivePetChoice('All pets');
                }}
              >
                Shop all pets
              </button>
            </p>
          )}
        </section>

        <section className="calm-banner container">
          <div className="calm-copy">
            <span>FOR EVERY PART OF THEIR DAY</span>
            <h2>
              Care for
              <br />
              every moment
            </h2>
            <p>
              Explore thoughtful finds for your favourite companions.
            </p>
            <a href="#categories" className="light-button">
              Explore essentials <ArrowRight size={15} />
            </a>
          </div>

          <div className="calm-product" aria-hidden="true">
            <div className="bottle bottle-one">
              PET
              <br />
              <b>CARE</b>
            </div>
            <div className="bottle bottle-two">
              TAILYRO
              <br />
              <small>Everyday essentials</small>
            </div>
            <div className="bottle bottle-three">
              MADE
              <br />
              WITH LOVE
            </div>
          </div>

          <div className="sparkle s1">✳</div>
          <div className="sparkle s2">✦</div>
        </section>

        <section className="container benefits-section">
          <SectionHeading>More to love from Tailyro</SectionHeading>

          <div className="benefit-grid">
            <div className="benefit-card">
              <span>
                <ShoppingBag />
              </span>
              <b>
                Everyday
                <br />
                essentials
              </b>
            </div>

            <div className="benefit-card">
              <span>
                <Truck />
              </span>
              <b>
                Finds for
                <br />
                dogs and cats
              </b>
            </div>

            <div className="benefit-card">
              <span>
                <MessageCircle />
              </span>
              <b>
                Gifts for
                <br />
                pet lovers
              </b>
            </div>

            <div className="benefit-card">
              <span>
                <PawPrint />
              </span>
              <b>
                Made for
                <br />
                happy companions
              </b>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="footer-blue">
          <div className="container footer-support">
            <span>Love them. Spoil them. Tailyro.</span>
            <a href="#categories">
              <PawPrint /> Shop for pets
            </a>
            <a href="#gifts">
              <MessageCircle /> Explore gifts
            </a>
            <a href="#top" className="back-top">
              ↑ Back to Top
            </a>
          </div>
        </div>

        <div className="footer-links container">
          <div className="footer-brand">
            Tailyro<span>.</span>
          </div>

          <div className="footer-link-list">
            <a href="#about">About</a>
            <a href="#categories">Shop</a>
            <a href="#gifts">Gifts</a>
            <a href="#help">Help</a>
            <a href="#account">My Account</a>
          </div>

          <div className="socials">
            <a href="#facebook" aria-label="Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2v2.2H7.6V13h2.7v8h3.2Z"
                  fill="currentColor"
                />
              </svg>
            </a>

            <a href="#instagram" aria-label="Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <rect
                  x="3"
                  y="3"
                  width="18"
                  height="18"
                  rx="5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
              </svg>
            </a>

            <a href="#youtube" aria-label="YouTube">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8ZM10 15.2V8.8l5.5 3.2-5.5 3.2Z"
                  fill="currentColor"
                />
              </svg>
            </a>
          </div>
        </div>

        <div className="legal container">
          <span>© Copyright 2026, Tailyro Pet Co.</span>
          <a href="#terms">Terms of Use</a>
          <a href="#privacy">Privacy Policy</a>
          <a href="#accessibility">Accessibility</a>
        </div>
      </footer>

      {notice && (
        <div className="toast" role="status">
          <Check size={17} /> {notice}
        </div>
      )}
    </div>
  );
}
