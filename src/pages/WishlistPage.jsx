import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard.jsx";

export default function WishlistPage({ products = [], favorites = [], toggleFavorite = () => {}, addToCart = () => {}, openQuickView = () => {}, availability = {}, inventory = {} }) {
  const savedProducts = products.filter((product) => favorites.includes(product.id));

  return (
    <main className="wishlist-page section-pad">
      <div className="page-width">
        <div className="cart-page-heading">
          <div>
            <span className="eyebrow"><i /> YOUR SAVED LITTLE JOYS</span>
            <h1>Things you <em>love.</em></h1>
            <p>{savedProducts.length ? `${savedProducts.length} treats saved for another lovely moment.` : "Keep the treats you love close at hand."}</p>
          </div>
          <Link to="/categories" className="text-link">Explore the menu <span>↗</span></Link>
        </div>

        {savedProducts.length ? (
          <div className="product-grid wishlist-grid">
            {savedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={addToCart}
                onQuickView={openQuickView}
                isFavorite
                onFavorite={toggleFavorite}
                isAvailable={availability[product.id] !== false}
                stockQuantity={inventory[product.id]}
              />
            ))}
          </div>
        ) : (
          <div className="wishlist-empty">
            <span aria-hidden="true">♡</span>
            <h2>Your favourites will live here.</h2>
            <p>Tap the heart on a product to save it for later.</p>
            <Link to="/categories" className="button button-gold">Find something lovely <span>↗</span></Link>
          </div>
        )}
      </div>
    </main>
  );
}
