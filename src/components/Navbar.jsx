import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { formatPrice } from "../data/products.js";
import { storeProfile } from "../data/store.js";

const logo = "/paras-logo.webp";

export default function Navbar({ cartCount = 0, cartSubtotal = 0, favoritesCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const close = () => setMenuOpen(false);
  const homeAnchor = (id) => `/#${id}`;

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    const handleHistoryNavigation = () => setMenuOpen(false);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("popstate", handleHistoryNavigation);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("popstate", handleHistoryNavigation);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  return (
    <header className="site-header" ref={menuRef}>
      <a className="skip-to-content" href="#main-content">Skip to content</a>
      <div className="announcement-bar">
        <span>FRESHLY CRAFTED, BEAUTIFULLY SHARED</span>
        <span className="announcement-divider" aria-hidden="true">✦</span>
        <span>FREE DELIVERY ON ORDERS ABOVE ₹999</span>
      </div>
      <div className="navbar-inner">
        <Link to="/" className="brand-lockup" onClick={close} aria-label="Paras Confectionary home">
          <span className="brand-seal"><img src={logo} alt="" width="43" height="43" /></span>
          <span className="brand-words"><strong>Paras</strong><small>CONFECTIONARY</small></span>
        </Link>

        <nav id="primary-navigation" className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          <NavLink to="/" onClick={close} end>Home</NavLink>
          <NavLink to="/categories" onClick={close}>Our Menu</NavLink>
          <Link to={homeAnchor("story")} onClick={close}>Our Story</Link>
          <Link to={homeAnchor("visit")} onClick={close}>Visit Us</Link>
          <a className="nav-whatsapp-link" href={storeProfile.whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={close}>WhatsApp · {storeProfile.whatsappDisplay}</a>
          <NavLink to="/admin" className="nav-admin-link" onClick={close}>Admin</NavLink>
          <NavLink to="/account" className="nav-account-link" onClick={close}>Account</NavLink>
          <Link to="/orders" className="mobile-orders-link" onClick={close}>My Orders</Link>
        </nav>

        <div className="nav-actions">
          <Link to="/categories" className="nav-search" aria-label="Browse the menu">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          </Link>
          <Link to="/wishlist" className="nav-wishlist" aria-label={`View saved favourites, ${favoritesCount} ${favoritesCount === 1 ? "item" : "items"}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.7c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 8.8 2.7Z" /></svg>
            {favoritesCount > 0 && <span className="wishlist-bubble">{favoritesCount > 99 ? "99+" : favoritesCount}</span>}
          </Link>
          <Link to="/orders" className="nav-orders" aria-label="View my orders">Orders</Link>
          <Link to="/account" className="nav-account" aria-label="View customer account">Account</Link>
          <Link to="/cart" className="nav-cart" aria-label={`Shopping bag with ${cartCount} ${cartCount === 1 ? "item" : "items"}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
            <span className="cart-bubble" aria-live="polite">{cartCount > 99 ? "99+" : cartCount}</span>
          </Link>
          <span className="nav-mini-total">{cartCount ? formatPrice(cartSubtotal) : ""}</span>
          <button
            type="button"
            className={`mobile-menu-toggle ${menuOpen ? "active" : ""}`}
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-controls="primary-navigation"
            aria-expanded={menuOpen}
          ><span /><span /></button>
        </div>
      </div>
    </header>
  );
}
