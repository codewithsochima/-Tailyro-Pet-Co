import { useEffect, useState, type FormEvent } from 'react';

import {
  ChevronDown,
  Menu,
  Search,
  ShoppingCart,
  UserRound,
  X,
  PawPrint,
  CircleHelp,
  ShieldCheck,
  ArrowRight,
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
  const [accountOpen, setAccountOpen] = useState(false);
  const [customerNotice, setCustomerNotice] = useState(false);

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

  const openAccountChooser = () => {
    setCustomerNotice(false);
    setAccountOpen(true);
    setMenuOpen(false);
  };

  const closeAccountChooser = () => {
    setAccountOpen(false);
    setCustomerNotice(false);
  };

  useEffect(() => {
    if (!accountOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAccountChooser();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [accountOpen]);

  return (
    <>
      <header className="site-header">
        <div className="nav-main">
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

          <a
            className="brand"
            href="/"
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

          <div className="nav-actions">
            <a href="#help" aria-label="Help">
              <CircleHelp />
              <span>Help</span>
              <ChevronDown size={12} />
            </a>

            <button
              className="account-trigger"
              type="button"
              aria-label="Sign in"
              onClick={openAccountChooser}
            >
              <UserRound />
              <span>Sign in</span>
            </button>

            <a
              href="/cart"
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

        <nav
          id="main-navigation"
          className={`nav-categories${menuOpen ? ' is-open' : ''}`}
          aria-label="Main navigation"
        >
          <a
            href="/dog"
            onClick={() => handlePetNavigation('dog')}
          >
            Dog
            <ChevronDown />
          </a>

          <a
            href="/cat"
            onClick={() => handlePetNavigation('cat')}
          >
            Cat
            <ChevronDown />
          </a>

          <a
            href="/"
            onClick={() => handlePetNavigation(undefined)}
          >
            Shop All Pets
            <ChevronDown />
          </a>

          <a href="/#deals" onClick={closeMenu}>
            Deals
          </a>

          <a href="/#products" onClick={closeMenu}>
            New Arrivals
          </a>

          <a href="/#gifts" onClick={closeMenu}>
            Gift Shop
          </a>
        </nav>
      </header>

      <div className="top-strip">
        <span>Love Them. Spoil Them. Tailyro.</span>
        <a href="/#categories">Shop dogs & cats</a>
      </div>

      {accountOpen && (
        <div
          className="account-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAccountChooser();
            }
          }}
        >
          <section
            className="account-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-modal-title"
            aria-describedby="account-modal-description"
          >
            <button
              className="account-modal-close"
              type="button"
              aria-label="Close sign-in options"
              onClick={closeAccountChooser}
            >
              <X size={20} />
            </button>

            <div className="account-modal-brand">
              <span><PawPrint size={23} /></span>
              <strong>Tailyro<span>.</span></strong>
            </div>

            <p className="account-modal-eyebrow">WELCOME TO TAILYRO</p>
            <h2 id="account-modal-title">How would you like to sign in?</h2>
            <p id="account-modal-description">
              Choose the account type you want to access.
            </p>

            <a className="account-choice admin-choice" href="/admin">
              <span className="account-choice-icon"><ShieldCheck size={22} /></span>
              <span className="account-choice-copy">
                <strong>Admin sign in</strong>
                <small>Access the store management dashboard.</small>
              </span>
              <ArrowRight size={19} />
            </a>

            <button
              className="account-choice customer-choice"
              type="button"
              onClick={() => setCustomerNotice(true)}
            >
              <span className="account-choice-icon"><UserRound size={22} /></span>
              <span className="account-choice-copy">
                <strong>Customer sign in</strong>
                <small>Customer accounts and Google sign-in.</small>
              </span>
              <ArrowRight size={19} />
            </button>

            {customerNotice && (
              <p className="customer-account-notice" role="status">
                Customer sign-in is the next planned phase. Google sign-in
                will be connected when customer authentication is implemented.
                You can continue browsing and shopping in the meantime.
              </p>
            )}

            <p className="account-modal-footer">
              Need help? Contact the Tailyro team.
            </p>
          </section>
        </div>
      )}

      <style>{`
        .account-trigger {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 0;
          border: 0;
          background: transparent;
          color: inherit;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
        }
        .account-trigger svg { width: 19px; height: 19px; }
        .account-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(7, 22, 48, .58);
          backdrop-filter: blur(3px);
        }
        .account-modal {
          position: relative;
          width: min(100%, 440px);
          padding: 32px;
          border: 1px solid #e7edf6;
          border-radius: 16px;
          background: #fff;
          color: #202b3b;
          box-shadow: 0 24px 80px rgba(0, 20, 55, .24);
        }
        .account-modal-close {
          position: absolute;
          top: 15px;
          right: 15px;
          display: grid;
          width: 36px;
          height: 36px;
          place-items: center;
          border: 0;
          border-radius: 50%;
          background: #f1f5fb;
          color: #52627a;
        }
        .account-modal-brand {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #0754c7;
          font-size: 23px;
          font-weight: 1000;
          letter-spacing: -1px;
        }
        .account-modal-brand > span {
          display: grid;
          width: 38px;
          height: 38px;
          place-items: center;
          border-radius: 11px;
          background: #eaf1ff;
        }
        .account-modal-brand strong span { color: #e9b72d; }
        .account-modal-eyebrow {
          margin: 25px 0 7px;
          color: #0754c7;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }
        .account-modal h2 {
          margin: 0;
          color: #14243c;
          font-size: 23px;
          line-height: 1.2;
          letter-spacing: -.6px;
        }
        .account-modal #account-modal-description {
          margin: 9px 0 23px;
          color: #68778b;
          font-size: 13px;
        }
        .account-choice {
          display: flex;
          width: 100%;
          min-height: 76px;
          align-items: center;
          gap: 13px;
          padding: 13px;
          border: 1px solid #dfe7f2;
          border-radius: 10px;
          background: #fff;
          color: #1b2c45;
          text-align: left;
          text-decoration: none;
          transition: border-color .18s, background .18s, transform .18s;
        }
        .account-choice + .account-choice { margin-top: 11px; }
        .account-choice:hover {
          border-color: #0754c7;
          background: #f7faff;
          transform: translateY(-1px);
        }
        .account-choice-icon {
          display: grid;
          width: 43px;
          height: 43px;
          flex: 0 0 43px;
          place-items: center;
          border-radius: 10px;
          background: #eaf1ff;
          color: #0754c7;
        }
        .account-choice-copy { display: grid; flex: 1; gap: 4px; }
        .account-choice-copy strong { font-size: 13px; }
        .account-choice-copy small { color: #718096; font-size: 11px; }
        .account-choice > svg { color: #8291a7; }
        .customer-account-notice {
          margin: 13px 0 0;
          padding: 12px;
          border: 1px solid #d7e5ff;
          border-radius: 8px;
          background: #f2f7ff;
          color: #31527e;
          font-size: 12px;
          line-height: 1.55;
        }
        .account-modal-footer {
          margin: 21px 0 0;
          color: #8792a2;
          font-size: 11px;
          text-align: center;
        }
        @media (max-width: 620px) {
          .account-trigger { display: none; }
          .account-modal { padding: 27px 21px 23px; }
          .account-modal h2 { max-width: 290px; font-size: 21px; }
        }
      `}</style>
    </>
  );
}
