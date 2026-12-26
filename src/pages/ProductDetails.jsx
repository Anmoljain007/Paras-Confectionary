import { useState } from "react";
import { Link, useParams } from "react-router-dom";

const products = [
  {
    id: 1,
    name: "Chocolate Dream Cake",
    category: "Cakes",
    price: 599,
    rating: 4.9,
    reviews: 120,
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1000",
    description:
      "A rich and delicious chocolate cake made with premium cocoa, smooth chocolate cream and freshly baked sponge layers.",
    ingredients:
      "Wheat flour, cocoa, sugar, milk, butter, chocolate and fresh cream.",
  },

  {
    id: 2,
    name: "Strawberry Delight",
    category: "Cakes",
    price: 549,
    rating: 4.8,
    reviews: 98,
    image:
      "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1000",
    description:
      "A soft and creamy strawberry cake filled with fresh strawberry cream and topped with delicious berries.",
    ingredients:
      "Wheat flour, strawberries, cream, sugar, milk and butter.",
  },

  {
    id: 3,
    name: "Glazed Donuts",
    category: "Donuts",
    price: 249,
    rating: 4.7,
    reviews: 76,
    image:
      "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=1000",
    description:
      "Soft, fluffy donuts covered with smooth chocolate glaze and colorful sprinkles.",
    ingredients:
      "Wheat flour, sugar, milk, butter, cocoa and chocolate glaze.",
  },

  {
    id: 4,
    name: "Premium Cookies",
    category: "Cookies",
    price: 199,
    rating: 4.8,
    reviews: 112,
    image:
      "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=1000",
    description:
      "Crunchy and delicious chocolate chip cookies baked with premium ingredients.",
    ingredients:
      "Wheat flour, butter, sugar, chocolate chips and vanilla.",
  },
];

function ProductDetails({ addToCart }) {
  const { id } = useParams();

  const product = products.find(
    (item) => item.id === Number(id)
  );

  const [quantity, setQuantity] = useState(1);

  if (!product) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold">
            Product Not Found 😔
          </h1>

          <Link
            to="/"
            className="mt-5 inline-block rounded-full bg-pink-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const increaseQuantity = () => {
    setQuantity((current) => current + 1);
  };

  const decreaseQuantity = () => {
    setQuantity((current) =>
      current > 1 ? current - 1 : 1
    );
  };

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addToCart(product);
    }

    alert(`${quantity} item(s) added to cart!`);
  };

  return (
    <div className="min-h-screen bg-[#fffaf7]">

      {/* Navbar */}
      <nav className="border-b border-pink-100 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">

          <Link
            to="/"
            className="flex items-center gap-2"
          >
            <span className="text-3xl">🍰</span>

            <span className="text-xl font-bold text-pink-600">
              Sweet Delights
            </span>
          </Link>

          <Link
            to="/"
            className="text-sm font-semibold text-gray-700 hover:text-pink-600"
          >
            ← Back to Shop
          </Link>

        </div>
      </nav>

      {/* Product */}
      <main className="mx-auto max-w-7xl px-6 py-12">

        {/* Breadcrumb */}
        <div className="mb-8 text-sm text-gray-500">
          Home / {product.category} /{" "}
          <span className="text-pink-600">
            {product.name}
          </span>
        </div>

        <div className="grid gap-12 md:grid-cols-2">

          {/* Image */}
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm">

            <img
              src={product.image}
              alt={product.name}
              className="h-[450px] w-full object-cover"
            />

          </div>

          {/* Information */}
          <div className="flex flex-col justify-center">

            <p className="text-sm font-semibold uppercase tracking-wider text-pink-600">
              {product.category}
            </p>

            <h1 className="mt-3 text-3xl font-bold text-gray-900 md:text-4xl">
              {product.name}
            </h1>

            {/* Rating */}
            <div className="mt-4 flex items-center gap-2">

              <div className="text-yellow-500">
                ★★★★★
              </div>

              <span className="text-sm text-gray-500">
                {product.rating} ({product.reviews} reviews)
              </span>

            </div>

            {/* Price */}
            <div className="mt-6">
              <span className="text-3xl font-bold text-gray-900">
                ₹{product.price}
              </span>

              <span className="ml-3 text-sm text-gray-400 line-through">
                ₹{product.price + 150}
              </span>

              <span className="ml-2 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-600">
                Save ₹150
              </span>
            </div>

            {/* Description */}
            <p className="mt-6 leading-7 text-gray-600">
              {product.description}
            </p>

            {/* Quantity */}
            <div className="mt-7">

              <p className="mb-3 text-sm font-semibold">
                Quantity
              </p>

              <div className="flex w-fit items-center overflow-hidden rounded-full border border-gray-200 bg-white">

                <button
                  onClick={decreaseQuantity}
                  className="px-5 py-3 text-lg hover:bg-pink-50"
                >
                  −
                </button>

                <span className="px-5 text-sm font-semibold">
                  {quantity}
                </span>

                <button
                  onClick={increaseQuantity}
                  className="px-5 py-3 text-lg hover:bg-pink-50"
                >
                  +
                </button>

              </div>
            </div>

            {/* Buttons */}
            <div className="mt-7 flex gap-3">

              <button
                onClick={handleAddToCart}
                className="flex-1 rounded-full bg-pink-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-pink-700"
              >
                🛒 Add to Cart
              </button>

              <button
                onClick={() =>
                  alert("Buy Now feature coming next!")
                }
                className="flex-1 rounded-full border-2 border-pink-600 px-6 py-3 text-sm font-bold text-pink-600 transition hover:bg-pink-50"
              >
                Buy Now
              </button>

            </div>

            {/* Delivery */}
            <div className="mt-8 grid grid-cols-3 gap-3">

              <div className="rounded-2xl bg-pink-50 p-4 text-center">
                <div className="text-2xl">🥛</div>
                <p className="mt-2 text-xs font-semibold">
                  Fresh Ingredients
                </p>
              </div>

              <div className="rounded-2xl bg-orange-50 p-4 text-center">
                <div className="text-2xl">👨‍🍳</div>
                <p className="mt-2 text-xs font-semibold">
                  Freshly Made
                </p>
              </div>

              <div className="rounded-2xl bg-yellow-50 p-4 text-center">
                <div className="text-2xl">🚚</div>
                <p className="mt-2 text-xs font-semibold">
                  Fast Delivery
                </p>
              </div>

            </div>

          </div>
        </div>

        {/* Details */}
        <section className="mt-16 rounded-3xl bg-white p-8 shadow-sm">

          <h2 className="text-xl font-bold">
            Product Details
          </h2>

          <p className="mt-4 text-sm leading-7 text-gray-600">
            {product.description}
          </p>

          <h3 className="mt-7 text-base font-bold">
            Ingredients
          </h3>

          <p className="mt-2 text-sm text-gray-600">
            {product.ingredients}
          </p>

        </section>

      </main>
    </div>
  );
}

export default ProductDetails;