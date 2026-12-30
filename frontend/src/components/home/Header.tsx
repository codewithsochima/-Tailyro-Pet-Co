
import { useState, type FormEvent } from 'react';

import {
  ChevronDown,
  Menu,
  Search,
  ShoppingCart,
  UserRound,
  X,
  PawPrint,
  CircleHelp,
} from 'lucide-react';

import type { Pet } from '../../data/home';

interface HeaderProps {
  query: string;
  onQuery: (query: string) => void;
  cart: number;
  onPet: (pet?: Pet) => void;
}

export default function Header({
  query,
  onQuery,
  cart,
  onPet,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMenuOpen(false);
  };

  const handlePetNavigation = (pet?: Pet) => {
    onPet(pet);
    setMenuOpen(false);
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <>
      <header className="site-header">
        {/* MAIN HEADER */}
        <div className="nav-main">

          {/* MOBILE MENU */}
          <button
            className="mobile-menu icon-button"
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>

          {/* TAILYRO BRAND */}
          <a
            className="brand"
            href="#top"
            aria-label="Tailyro Pet Co. home"
            onClick={() => handlePetNavigation(undefined)}
          >
            <span className="brand-mark" aria-hidden="true">
              <PawPrint size={27} strokeWidth={2.5} />
            </span>

            <span>
              Tailyro<span className="brand-dot">.</span>
            </span>
          </a>

          {/* SEARCH */}
          <form
            className="search-box"
            onSubmit={handleSearch}
            role="search"
          >
            <input
              type="search"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Search for food, toys, supplies and more"
              aria-label="Search products"
            />

            <button type="submit" aria-label="Search products">
              <Search size={19} />
            </button>
          </form>

          {/* HEADER ACTIONS */}
          <div className="nav-actions">

            <a href="#help" aria-label="Help">
              <CircleHelp />
              <span>Help</span>
              <ChevronDown size={12} />
            </a>

            <a href="#account" aria-label="Sign in">
              <UserRound />
              <span>Sign in</span>
            </a>

            <a
              href="#cart"
              className="cart-link"
              aria-label={`Cart, ${cart} items`}
            >
              <ShoppingCart />
              <span>Cart</span>
              <b>{cart}</b>
              <ChevronDown size={12} />
            </a>

          </div>
        </div>

        {/* CATEGORY NAVIGATION */}
        <nav
          id="main-navigation"
          className={`nav-categories${menuOpen ? ' is-open' : ''}`}
          aria-label="Main navigation"
        >
          <a
            href="#products"
            onClick={() => handlePetNavigation('dog')}
          >
            Dog
            <ChevronDown />
          </a>

          <a
            href="#products"
            onClick={() => handlePetNavigation('cat')}
          >
            Cat
            <ChevronDown />
          </a>

          <a
            href="#categories"
            onClick={() => handlePetNavigation(undefined)}
          >
            Shop All Pets
            <ChevronDown />
          </a>

          <a href="#deals" onClick={closeMenu}>
            Deals
          </a>

          <a href="#products" onClick={closeMenu}>
            New Arrivals
          </a>

          <a href="#gifts" onClick={closeMenu}>
            Gift Shop
          </a>

        </nav>
      </header>

      {/* PROMOTIONAL STRIP */}
      <div className="top-strip">
        <span>Love Them. Spoil Them. Tailyro.</span>
        <a href="#categories">Shop dogs & cats</a>
      </div>
    </>
  );
}
