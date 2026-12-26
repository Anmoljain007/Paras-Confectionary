import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { formatPrice, getDefaultVariant } from "../data/products.js";
import SmartImage from "./SmartImage.jsx";
import NutritionFacts from "./NutritionFacts.jsx";

function getInitialVariant(product) {
  if (!product) return null;
  return product.sizes?.find((item) => item.label === product.variant) || getDefaultVariant(product);
}

export default function QuickViewModal({ product, onClose, onAdd, availability = {}, inventory = {} }) {
  const [variant, setVariant] = useState(() => getInitialVariant(product));
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);
  const closeButtonRef = useRef(null);
  const closeTimer = useRef(null);

  useEffect(() => {
    if (!product) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new Event("paras:scroll-lock"));
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = document.querySelector(".quickview-modal");
      const focusable = dialog?.querySelectorAll(
        'button:not([disabled]), a[href], select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.dispatchEvent(new Event("paras:scroll-unlock"));
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(closeTimer.current);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [product, onClose]);

  if (!product) return null;

  const images = product.images?.length ? product.images : [product.image];
  const variants = product.sizes?.length ? product.sizes : [getDefaultVariant(product)];
  const selected = variant || getInitialVariant(product);
  const stockQuantity = Math.max(0, Number(inventory[product.id] ?? 0));
  const unavailable = availability[product.id] === false || stockQuantity < 1;

  const handleAdd = () => {
    if (unavailable || !selected) return;
    const addedToCart = onAdd?.(product, quantity, selected);
    if (addedToCart === false) return;
    setAdded(true);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(onClose, 700);
  };

  return createPortal(
    <div
      className="quickview-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="quickview-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quickview-title"
        aria-describedby="quickview-description"
        tabIndex={-1}
      >
        <button ref={closeButtonRef} type="button" className="quickview-close" onClick={onClose} aria-label="Close quick view">×</button>
        <div className="quickview-image-column">
          <div className="quickview-main-image">
            <SmartImage src={images[activeImage]} alt={`${product.name} product view`} sizes="(max-width: 700px) 90vw, 360px" />
          </div>
          {images.length > 1 && (
            <div className="quickview-thumbnails" aria-label="Product images">
              {images.map((image, index) => (
                <button key={`${image}-${index}`} type="button" className={activeImage === index ? "active" : ""} onClick={() => setActiveImage(index)} aria-label={`Show product image ${index + 1}`} aria-pressed={activeImage === index}>
                  <SmartImage src={image} alt="" sizes="58px" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="quickview-copy">
          <span className="eyebrow"><i /> {product.category}</span>
          <h2 id="quickview-title">{product.name}</h2>
          <div className="quickview-rating"><span aria-hidden="true">✦</span> <small>Freshly prepared by Paras</small></div>
          <strong className="quickview-price">{formatPrice(selected?.price ?? product.price)}</strong>
          <p className="quickview-description" id="quickview-description">{product.description}</p>
          <p className={`quickview-stock ${unavailable ? "is-out" : stockQuantity <= 3 ? "is-low" : ""}`} role="status">{unavailable ? "Currently out of stock" : stockQuantity <= 3 ? `Only ${stockQuantity} left in stock` : `${stockQuantity} available`}</p>
          {variants.length > 1 ? (
            <>
              <label className="quickview-label" htmlFor="quickview-variant">Choose size / pack</label>
              <select id="quickview-variant" value={selected?.label || ""} onChange={(event) => setVariant(variants.find((item) => item.label === event.target.value) || variants[0])}>
                {variants.map((item) => <option key={item.label} value={item.label}>{item.label} — {formatPrice(item.price)}</option>)}
              </select>
            </>
          ) : (
            <div className="quickview-single-size"><span>SIZE / PACK</span><strong>{selected?.label || product.weight}</strong></div>
          )}
          <div className="quickview-actions-row">
            <div className="quantity-control" aria-label="Quantity">
              <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button>
              <strong aria-live="polite">{quantity}</strong>
              <button type="button" onClick={() => setQuantity((value) => Math.min(20, stockQuantity, value + 1))} aria-label="Increase quantity" disabled={quantity >= Math.min(20, stockQuantity)}>+</button>
            </div>
            <button type="button" className="button button-gold quickview-add" onClick={handleAdd} disabled={unavailable || added}>
              {unavailable ? "Currently unavailable" : added ? "Added to bag ✓" : `Add to bag · ${formatPrice((selected?.price || product.price) * quantity)}`}
            </button>
          </div>
          <Link to={`/products/${product.id}`} className="quickview-details-link" onClick={onClose}>View full product details <span>↗</span></Link>
          <details className="quickview-nutrition"><summary>Estimated nutrition</summary><NutritionFacts nutrition={product.nutrition} compact /></details>
          <p className="quickview-allergen">{product.allergens}</p>
        </div>
      </section>
    </div>,
    document.body
  );
}
