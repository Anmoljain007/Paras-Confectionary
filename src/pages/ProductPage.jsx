import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard.jsx";
import { formatPrice, getDefaultVariant } from "../data/products.js";
import SmartImage from "../components/SmartImage.jsx";
import NutritionFacts from "../components/NutritionFacts.jsx";

export default function ProductPage(props) {
  const { id } = useParams();
  return <ProductPageContent key={id} id={id} {...props} />;
}

function ProductPageContent({ id, products = [], addToCart, openQuickView, favorites = [], toggleFavorite = () => {}, availability = {}, inventory = {} }) {
  const product = products.find((item) => String(item.id) === String(id));
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [variant, setVariant] = useState(() => getDefaultVariant(product));
  const [added, setAdded] = useState(false);
  const addedTimer = useRef(null);
  const related = useMemo(
    () => product ? products.filter((item) => item.id !== product.id && item.category === product.category && availability[item.id] !== false).slice(0, 4) : [],
    [product, products, availability]
  );

  useEffect(() => () => window.clearTimeout(addedTimer.current), []);

  if (!product) {
    return <main className="not-found page-width">
      <span aria-hidden="true">✦</span>
      <h1>That sweet thing wandered off.</h1>
      <p>We couldn't find this product.</p>
      <Link to="/categories" className="button button-gold">Back to the menu ↗</Link>
    </main>;
  }

  const gallery = product.images?.length ? product.images : [product.image];
  const selected = variant || getDefaultVariant(product);
  const stockQuantity = Math.max(0, Number(inventory[product.id] ?? 0));
  const unavailable = availability[product.id] === false || stockQuantity < 1;
  const addCurrent = () => {
    if (unavailable || !selected) return;
    const addedToCart = addToCart(product, quantity, selected);
    if (addedToCart === false) return;
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <main className="product-detail-page">
      <div className="page-width product-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">HOME</Link><span aria-hidden="true">/</span><Link to="/categories">MENU</Link><span aria-hidden="true">/</span><span aria-current="page">{product.name.toUpperCase()}</span>
      </div>
      <section className="page-width product-detail-layout">
        <div className="product-gallery">
          <div className="product-main-image">
            <SmartImage src={gallery[activeImage]} alt={product.name} sizes="(max-width: 820px) 100vw, 52vw" loading="eager" fetchPriority="high" />
            {product.badge && <span className="product-detail-badge">{product.badge}</span>}
            <button type="button" className={`detail-favorite ${favorites.includes(product.id) ? "is-favorite" : ""}`} onClick={() => toggleFavorite(product.id)} aria-pressed={favorites.includes(product.id)} aria-label={favorites.includes(product.id) ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}>
              {favorites.includes(product.id) ? "♥" : "♡"} <span>{favorites.includes(product.id) ? "Saved" : "Save"}</span>
            </button>
          </div>
          {gallery.length > 1 && (
            <div className="product-thumbnails" aria-label="Product image gallery">
              {gallery.map((image, index) => (
                <button type="button" key={`${image}-${index}`} className={activeImage === index ? "active" : ""} onClick={() => setActiveImage(index)} aria-label={`Show product image ${index + 1}`} aria-pressed={activeImage === index}>
                  <SmartImage src={image} alt="" sizes="75px" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product-detail-copy">
          <span className="eyebrow"><i /> {product.category.toUpperCase()}</span>
          <h1>{product.name}</h1>
          <div className="detail-rating no-reviews"><span aria-hidden="true">✦</span><small>Freshly prepared · Crafted with care</small></div>
          <div className="detail-price">{formatPrice(selected.price)} <span>/ {selected.label}</span></div>
          <p className="detail-description">{product.description}</p>
          <p className={`detail-stock-status ${unavailable ? "is-out" : stockQuantity <= 3 ? "is-low" : ""}`} role="status">{unavailable ? "Currently out of stock" : stockQuantity <= 3 ? `Only ${stockQuantity} left in stock` : `${stockQuantity} available`}</p>
          <div className="detail-rule" />
          {(product.sizes?.length ?? 0) > 1 ? (
            <>
              <label className="detail-label" htmlFor="product-size">SIZE / PACK</label>
              <select className="detail-size-select" id="product-size" value={selected.label} onChange={(event) => setVariant(product.sizes.find((item) => item.label === event.target.value) || getDefaultVariant(product))}>
                {product.sizes.map((item) => <option key={item.label} value={item.label}>{item.label} · {formatPrice(item.price)}</option>)}
              </select>
            </>
          ) : (
            <div className="detail-single-size"><span className="detail-label">SIZE / PACK</span><strong>{selected.label}</strong></div>
          )}
          <div className="detail-quantity-row">
            <div>
              <span className="detail-label">QUANTITY</span>
              <div className="quantity-control" aria-label="Quantity">
                <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button>
                <strong aria-live="polite">{quantity}</strong>
                <button type="button" onClick={() => setQuantity((value) => Math.min(20, Math.max(1, stockQuantity), value + 1))} disabled={quantity >= Math.min(20, stockQuantity)} aria-label="Increase quantity">+</button>
              </div>
            </div>
            <span className="detail-fresh-tag">✦ MADE FRESH TO ORDER</span>
          </div>
          <button type="button" className="button button-gold add-detail-button" onClick={addCurrent} disabled={unavailable}>
            {unavailable ? "Currently unavailable" : added ? "Added to your bag ✓" : `Add to bag · ${formatPrice(selected.price * quantity)}`} {!unavailable && <span>↗</span>}
          </button>
          <div className="detail-assurance">
            <div><span aria-hidden="true">✦</span><p><strong>Freshly crafted</strong><small>Made with care for you</small></p></div>
            <div><span aria-hidden="true">◇</span><p><strong>Carefully packed</strong><small>Arrives ready to enjoy</small></p></div>
          </div>
          <details className="detail-accordion" open><summary>Ingredients & allergens</summary><p>{product.ingredients}</p><small>{product.allergens}</small></details>
          <details className="detail-accordion"><summary>Nutrition & serving</summary><NutritionFacts nutrition={product.nutrition} /></details>
          <details className="detail-accordion"><summary>Freshness & delivery</summary><p>{product.note} Delivery is ₹50 on orders below ₹999 and complimentary at ₹999 or above.</p></details>
        </div>
      </section>

      <section className="product-details-extra section-pad">
        <div className="page-width product-details-extra-grid">
          <div><span className="eyebrow"><i /> THE LITTLE DETAILS</span><h2>Made for the <em>moment.</em></h2><p>Every product is prepared in small batches. For custom messages, celebration sizes or specific dietary questions, please confirm details with the store before placing an order.</p></div>
          <div className="product-facts">
            <div><span>01</span><strong>Fresh preparation</strong><small>Prepared in small batches</small></div>
            <div><span>02</span><strong>Careful packing</strong><small>Handled with a little extra care</small></div>
            <div><span>03</span><strong>Allergen awareness</strong><small>Ask us before ordering if you have allergies</small></div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="related-section section-pad">
          <div className="page-width">
            <div className="related-heading"><div><span className="eyebrow"><i /> MORE TO LOVE</span><h2>Made for your <em>next bite.</em></h2></div><Link className="text-link" to={`/categories?category=${encodeURIComponent(product.category)}`}>View all <span>↗</span></Link></div>
            <div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} onAdd={addToCart} onQuickView={openQuickView} isFavorite={favorites.includes(item.id)} onFavorite={toggleFavorite} isAvailable={availability[item.id] !== false} stockQuantity={inventory[item.id]} />)}</div>
          </div>
        </section>
      )}
    </main>
  );
}
