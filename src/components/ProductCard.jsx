import { formatPrice } from "../data/products.js";
import SmartImage from "./SmartImage.jsx";

export default function ProductCard({
  product,
  onAdd = () => {},
  onQuickView = () => {},
  isFavorite = false,
  onFavorite = () => {},
  isAvailable = true,
  stockQuantity,
}) {
  if (!product) return null;

  return (
    <article className={`product-card ${!isAvailable ? "is-unavailable" : ""}`} data-reveal>
      <div className="product-card-photo-wrap">
        <button
          type="button"
          className="product-card-photo-button"
          onClick={() => onQuickView(product)}
          aria-label={`Quick view ${product.name}`}
        >
          <SmartImage
            className="product-card-photo"
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 560px) 88vw, (max-width: 900px) 44vw, 25vw"
          />
        </button>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        {isAvailable && Number.isFinite(stockQuantity) && stockQuantity > 0 && stockQuantity <= 3 && <span className="product-stock-hint">Only {stockQuantity} left</span>}
        <button
          type="button"
          className={`favorite-button ${isFavorite ? "is-favorite" : ""}`}
          onClick={() => onFavorite(product.id)}
          aria-label={isFavorite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={isFavorite}
        >
          {isFavorite ? "♥" : "♡"}
        </button>
        <button
          type="button"
          className="quick-add"
          onClick={() => onAdd(product)}
          disabled={!isAvailable}
          aria-label={isAvailable ? `Add ${product.name} to cart` : `${product.name} is currently unavailable`}
        >
          <span aria-hidden="true">{isAvailable ? "+" : "—"}</span>
        </button>
        <button type="button" className="quick-view-trigger" onClick={() => onQuickView(product)}>
          Quick view <span aria-hidden="true">↗</span>
        </button>
        {!isAvailable && <span className="product-unavailable-overlay">Currently unavailable</span>}
      </div>
      <div className="product-card-info">
        <div className="product-meta-row">
          <span>{product.category}</span>
          <span className="product-fresh-tag">MADE FRESH</span>
        </div>
        <button type="button" className="product-title-button" onClick={() => onQuickView(product)}>
          <h3>{product.name}</h3>
        </button>
        <div className="product-card-bottom">
          <strong>{formatPrice(product.price)}</strong>
          <span>{product.weight}</span>
        </div>
      </div>
    </article>
  );
}
