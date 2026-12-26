import { Link } from "react-router-dom";

function ProductCard({ product, addToCart }) {
  return (
    <div className="group overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">

      {/* Image */}
      <Link to={`/products/${product.id}`}>
        <div className="relative overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            className="h-48 w-full object-cover transition duration-500 group-hover:scale-105"
          />

          <button
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg shadow-md"
            onClick={(e) => e.preventDefault()}
          >
            ♡
          </button>
        </div>
      </Link>

      {/* Product information */}
      <div className="p-4">

        <p className="text-xs font-medium text-pink-500">
          {product.category}
        </p>

        <Link to={`/products/${product.id}`}>
          <h3 className="mt-1 text-base font-semibold text-gray-900 hover:text-pink-600">
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 flex items-center gap-1 text-sm">
          <span className="text-yellow-500">★</span>
          <span>{product.rating}</span>
        </div>

        <div className="mt-4 flex items-center justify-between">

          <span className="text-xl font-bold">
            ₹{product.price}
          </span>

          <button
            onClick={() => addToCart(product)}
            className="rounded-full bg-pink-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-pink-700"
          >
            + Add to Cart
          </button>

        </div>
      </div>
    </div>
  );
}

export default ProductCard;