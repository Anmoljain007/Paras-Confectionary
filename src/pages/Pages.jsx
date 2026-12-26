import { useState } from "react";
import "./Pages.css";

const categories = [
  {
    id: 1,
    name: "Cakes",
    description: "Birthday, chocolate and celebration cakes",
    emoji: "🎂",
    count: "25+ Products",
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: 2,
    name: "Donuts",
    description: "Soft, fresh and delicious glazed donuts",
    emoji: "🍩",
    count: "15+ Products",
    image:
      "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: 3,
    name: "Cookies",
    description: "Crunchy cookies baked with love",
    emoji: "🍪",
    count: "20+ Products",
    image:
      "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: 4,
    name: "Cupcakes",
    description: "Small treats with big flavors",
    emoji: "🧁",
    count: "18+ Products",
    image:
      "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: 5,
    name: "Chocolates",
    description: "Rich and delicious chocolate treats",
    emoji: "🍫",
    count: "30+ Products",
    image:
      "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: 6,
    name: "Pastries",
    description: "Fresh cream and fruit pastries",
    emoji: "🥐",
    count: "12+ Products",
    image:
      "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80",
  },
];

function Categories() {
  const [search, setSearch] = useState("");

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="categories-page">

      {/* PAGE HERO */}

      <section className="categories-hero">

        <div className="categories-hero-content">

          <p className="categories-small-title">
            PARAS CONFECTIONARY
          </p>

          <h1>
            Explore Our
            <br />
            Sweet Collection 🍰
          </h1>

          <p>
            Discover freshly baked cakes, cookies, donuts,
            chocolates and many more delicious treats.
          </p>

        </div>

        <div className="categories-hero-image">
          <img
            src="https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=900&q=80"
            alt="Sweet collection"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

      </section>


      {/* SEARCH */}

      <section className="category-search-section">

        <div className="category-search">

          <span>🔍</span>

          <input
            type="text"
            placeholder="Search categories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>

      </section>


      {/* CATEGORIES */}

      <section className="all-categories">

        <div className="categories-title">

          <p>OUR CATEGORIES</p>

          <h2>
            Choose Your Favourite 🍰
          </h2>

          <span>
            Something sweet for every mood and every occasion.
          </span>

        </div>


        <div className="categories-grid">

          {filteredCategories.map((category) => (

            <div
              className="large-category-card"
              key={category.id}
            >

              <div className="large-category-image">

                <img
                  src={category.image}
                  alt={category.name}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />

                <div className="category-emoji">
                  {category.emoji}
                </div>

              </div>


              <div className="large-category-content">

                <div className="category-name-row">

                  <h3>{category.name}</h3>

                  <span>
                    {category.count}
                  </span>

                </div>

                <p>
                  {category.description}
                </p>

                <button>
                  Explore {category.name} →
                </button>

              </div>

            </div>

          ))}

        </div>


        {/* NO RESULT */}

        {filteredCategories.length === 0 && (

          <div className="no-category">

            <div>😔</div>

            <h3>No category found</h3>

            <p>
              Try searching for another category.
            </p>

          </div>

        )}

      </section>


      {/* BOTTOM OFFER */}

      <section className="categories-offer">

        <div>

          <p>
            SWEET DEAL FOR YOU 🎁
          </p>

          <h2>
            Get 20% OFF Your First Order
          </h2>

          <span>
            Freshly baked happiness delivered to your doorstep.
          </span>

        </div>

        <button>
          Shop Now →
        </button>

      </section>

    </div>
  );
}

export default Categories;