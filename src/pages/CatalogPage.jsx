import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard.jsx";
import SectionHeading from "../components/SectionHeading.jsx";
import SmartImage from "../components/SmartImage.jsx";

export default function CatalogPage({ products = [], categories = [], addToCart, openQuickView, favorites = [], toggleFavorite = () => {}, availability = {}, manualAvailability = {}, inventory = {} }) {
  const [params, setParams] = useSearchParams();
  const publishedCategories = useMemo(() => categories.filter((category) => category.published !== false && category.count >= 5 && category.count <= 10), [categories]);
  const publishedNames = useMemo(() => new Set(publishedCategories.map((category) => category.name)), [publishedCategories]);
  const requestedCategory = params.get("category") || "All";
  const activeCategory = requestedCategory === "All" || publishedNames.has(requestedCategory) ? requestedCategory : "All";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      if (manualAvailability[product.id] === false || !publishedNames.has(product.category)) return false;
      const matchesCategory = activeCategory === "All" || product.category === activeCategory;
      const matchesSearch = `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
    if (sort === "price-low") return [...filtered].sort((a, b) => a.price - b.price);
    if (sort === "price-high") return [...filtered].sort((a, b) => b.price - a.price);
    if (sort === "name") return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [activeCategory, search, sort, manualAvailability, publishedNames, products]);

  const chooseCategory = (name) => {
    setParams(name === "All" ? {} : { category: name }, { replace: true });
  };
  const activeMeta = publishedCategories.find((category) => category.name === activeCategory);
  const publishedProductCount = products.filter((product) => publishedNames.has(product.category)).length;

  return <main className="catalog-page">
    <section className="catalog-masthead"><div className="page-width"><span className="eyebrow"><i /> THE PARAS COLLECTION · {products.length} LITTLE INDULGENCES</span><h1>Our menu, <em>made for moments.</em></h1><p>A carefully made little something for every kind of day.</p><div className="catalog-breadcrumb">HOME <span>/</span> MENU</div></div></section>
    <section className="catalog-body section-pad"><div className="page-width">
      {activeMeta && <div className="catalog-category-feature"><SmartImage src={activeMeta.image} alt="" /><div><span className="eyebrow"><i /> EXPLORE {activeMeta.name.toUpperCase()}</span><h2>{activeMeta.name}, <em>made with love.</em></h2><p>{activeMeta.label}. Browse {activeMeta.count} thoughtfully made favourites.</p></div></div>}
      <SectionHeading eyebrow="TAKE YOUR PICK" title={<>Find a new <em>favourite.</em></>} description="Freshly made, thoughtfully finished and ready to make your day." />
      <div className="catalog-tools"><div className="catalog-category-chips" role="group" aria-label="Filter product categories"><button type="button" className={activeCategory === "All" ? "active" : ""} onClick={() => chooseCategory("All")}>All treats <span>{publishedProductCount}</span></button>{publishedCategories.map((category) => <button key={category.name} type="button" className={activeCategory === category.name ? "active" : ""} onClick={() => chooseCategory(category.name)}>{category.name}<span>{category.count}</span></button>)}</div>
        <div className="catalog-control-row"><label className="catalog-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search something sweet" aria-label="Search products" />{search && <button type="button" className="catalog-clear-search" onClick={() => setSearch("")} aria-label="Clear search">×</button>}</label><label className="sort-control"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="name">Name: A to Z</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div>
      </div>
      <div className="catalog-result-line"><span>{visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"} found</span><span>MADE FRESH · ALWAYS</span></div>
      {visibleProducts.length ? <div className="product-grid catalog-products">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} onQuickView={openQuickView} isFavorite={favorites.includes(product.id)} onFavorite={toggleFavorite} isAvailable={availability[product.id] !== false} stockQuantity={inventory[product.id]} />)}</div> : <div className="catalog-empty"><span>✦</span><h3>No treats found just yet.</h3><p>Try another search or choose a different category.</p><button type="button" className="button button-gold" onClick={() => { setSearch(""); chooseCategory("All"); }}>Show everything</button></div>}
    </div></section>
  </main>;
}
