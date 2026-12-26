import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ScrollStory from "../components/ScrollStory.jsx";
import ProductCard from "../components/ProductCard.jsx";
import SectionHeading from "../components/SectionHeading.jsx";

import SmartImage from "../components/SmartImage.jsx";
import { storeProfile } from "../data/store.js";

const CakeScene = lazy(() => import("../components/CakeScene.jsx"));

gsap.registerPlugin(ScrollTrigger);

export default function HomePage({ products = [], categories = [], addToCart, openQuickView, favorites = [], toggleFavorite = () => {}, availability = {}, inventory = {} }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const publishedCategories = useMemo(() => categories.filter((category) => category.published !== false && category.count >= 5 && category.count <= 10), [categories]);
  const publishedNames = useMemo(() => new Set(publishedCategories.map((category) => category.name)), [publishedCategories]);
  const featured = useMemo(() => {
    const eligible = products.filter((product) => publishedNames.has(product.category));
    const source = activeCategory === "All" ? eligible.slice(0, 10) : eligible.filter((product) => product.category === activeCategory);
    return source.filter((product) => availability[product.id] !== false).slice(0, 8);
  }, [activeCategory, availability, products, publishedNames]);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context;
    const buildAnimations = () => {
      context?.revert();
      context = undefined;
      if (motionPreference.matches) return;
      context = gsap.context(() => {
        gsap.from(".hero-kicker, .hero-title, .hero-description, .hero-supporting, .hero-actions, .hero-proof", { y: 24, opacity: 0, duration: 0.62, stagger: 0.075, ease: "power3.out", delay: 0.08 });
        gsap.from(".hero-art", { scale: 0.9, opacity: 0, rotate: -4, duration: 0.68, ease: "power3.out", delay: 0.06 });
        gsap.utils.toArray("[data-reveal]").forEach((element) => gsap.fromTo(element, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 90%", once: true } }));
      });
    };
    buildAnimations();
    motionPreference.addEventListener?.("change", buildAnimations);
    return () => {
      motionPreference.removeEventListener?.("change", buildAnimations);
      context?.revert();
    };
  }, []);

  return <main>
    <section className="hero-section">
      <div className="hero-backdrop-glow" />
      <div className="hero-topline page-width"><span>PREMIUM BAKERY & CAFÉ</span><span>EST. WITH LOVE · INDIA</span></div>
      <div className="hero-layout page-width">
        <div className="hero-copy">
          <p className="hero-kicker"><span /> THE ART OF SOMETHING SWEET</p>
          <h1 className="hero-title"><span className="hero-title-main">PARAS</span><em>Confectionary</em></h1>
          <p className="hero-description">Baked with passion.<br />Served with <span>love.</span></p>
          <p className="hero-supporting">Cakes, pastries, desserts & little reasons to celebrate — freshly crafted for your sweetest moments.</p>
          <div className="hero-actions"><Link to="/categories" className="button button-gold">Explore the menu <span>↗</span></Link><a href="#story" className="button button-outline">Our story <span>↓</span></a></div>
          <div className="hero-proof"><div className="proof-avatars"><span>✦</span><span>✿</span><span>♡</span></div><div><strong>Made fresh, always</strong><small>A little joy in every bite</small></div></div>
        </div>
        <div className="hero-art">
          <div className="hero-art-halo" /><div className="hero-art-orbit orbit-a" /><div className="hero-art-orbit orbit-b" />
          <div className="hero-cake-ribbon ribbon-one" /><div className="hero-cake-ribbon ribbon-two" />
          <Suspense fallback={<div className="cake-scene cake-scene-loading" aria-label="Loading signature cake"><SmartImage src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=88" alt="Signature chocolate cake" /></div>}>
            <CakeScene className="hero-cake-canvas" />
          </Suspense>
          <span className="hero-side-note note-one">HAND FINISHED</span><span className="hero-side-note note-two">MADE WITH WONDER</span>
          <div className="hero-product-note"><span>THE SIGNATURE</span><strong>Chocolate Truffle</strong><small>Rich · Silky · Unforgettable</small></div>
          <span className="hero-scroll-marker"><i /> SCROLL TO DISCOVER</span>
        </div>
      </div>
      <div className="hero-bottom-line page-width"><span>FRESHLY BAKED DAILY</span><span>✦</span><span>PREMIUM INGREDIENTS</span><span>✦</span><span>MADE TO BE SHARED</span></div>
    </section>

    <ScrollStory />

    <section className="ingredients-section section-pad"><div className="page-width ingredients-layout">
      <div className="ingredients-copy" data-reveal><span className="eyebrow"><i /> NOTHING BUT THE GOOD</span><h2>Beautiful bakes.<br /><em>Better ingredients.</em></h2><p>We believe the best desserts begin long before the first bite. Thoughtful ingredients, honest recipes and a little patience make all the difference.</p><Link to="/categories" className="text-link">Discover our menu <span>↗</span></Link></div>
      <div className="ingredient-list">{[{n:"01",title:"Fresh fruit",text:"Picked for colour, flavour and freshness.",symbol:"✿"},{n:"02",title:"Fine chocolate",text:"A rich, deep finish in every chocolate creation.",symbol:"◇"},{n:"03",title:"Real cream",text:"Whipped slowly for a soft, cloud-like finish.",symbol:"❋"},{n:"04",title:"Baked with care",text:"Small details. Beautifully made, every day.",symbol:"✦"}].map((item) => <div className="ingredient-row" key={item.n} data-reveal><span className="ingredient-index">{item.n}</span><span className="ingredient-symbol">{item.symbol}</span><div><strong>{item.title}</strong><p>{item.text}</p></div><span className="ingredient-arrow">↗</span></div>)}</div>
    </div></section>

    <section className="category-section section-pad"><div className="page-width"><SectionHeading eyebrow="A LITTLE SOMETHING FOR EVERYONE" title={<>Find your <em>kind of sweet.</em></>} description={`${publishedCategories.length} collections, with something lovely in every one.`} />
      <div className="category-grid">{publishedCategories.map((category, index) => <Link to={`/categories?category=${encodeURIComponent(category.name)}`} className={`category-tile category-tile-${index + 1}`} key={category.name} data-reveal><SmartImage src={category.image} alt={category.name} loading="lazy" /><span className="category-tile-shade" /><span className="category-tile-symbol">{category.icon}</span><span className="category-tile-caption"><strong>{category.name}</strong><small>{category.count} freshly made favourites</small></span><span className="category-tile-arrow">↗</span></Link>)}</div>
    </div></section>

    <section className="signature-section section-pad" id="signature"><div className="page-width"><div className="signature-heading"><SectionHeading eyebrow="THE ONES YOU LOVE MOST" title={<>A few <em>favourites.</em></>} description="The sweet things people come back for." align="left" /><Link to="/categories" className="text-link signature-all">View the full menu <span>↗</span></Link></div>
      <div className="filter-pills" role="group" aria-label="Filter featured products">{["All", ...publishedCategories.map((category) => category.name)].map((name) => <button type="button" key={name} className={activeCategory === name ? "active" : ""} aria-pressed={activeCategory === name} onClick={() => setActiveCategory(name)}>{name}</button>)}</div>
      {featured.length ? (
        <div className="product-grid">{featured.map((product) => <ProductCard key={product.id} product={product} onAdd={addToCart} onQuickView={openQuickView} isFavorite={favorites.includes(product.id)} onFavorite={toggleFavorite} isAvailable={availability[product.id] !== false} stockQuantity={inventory?.[product.id]} />)}</div>
      ) : (
        <div className="featured-empty"><p>That collection is having a little rest. Explore the full menu for more treats.</p><Link to="/categories" className="text-link">Browse every collection <span>↗</span></Link></div>
      )}
    </div></section>

    <section className="celebration-banner"><div className="celebration-image" data-reveal><SmartImage src="https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1400&q=90" alt="Chocolate dessert finished with care" loading="lazy" /></div><div className="celebration-content" data-reveal><span className="eyebrow"><i /> MAKE THE MOMENT YOURS</span><h2>Every day deserves<br /><em>a little celebration.</em></h2><p>Big milestones, tiny wins, or just because. Find something lovely to make the moment sweeter.</p><Link to="/categories" className="button button-gold">Find your treat <span>↗</span></Link><span className="celebration-stamp">MADE<br />WITH<br />LOVE</span></div></section>

    <section className="visit-section section-pad" id="visit"><div className="page-width visit-card"><div className="visit-copy" data-reveal><span className="eyebrow"><i /> COME SAY HELLO</span><h2>Some sweetness<br /><em>is best shared.</em></h2><p>Have a celebration coming up, a custom cake in mind, or just a sweet tooth? We'd love to welcome you.</p><div className="visit-store-details"><strong>{storeProfile.name}</strong><address>{storeProfile.address}</address><span>Owner: {storeProfile.owner}</span></div><div className="visit-actions"><Link to="/categories" className="button button-gold">Explore the menu <span>↗</span></Link><a className="text-link" href={storeProfile.mapUrl} target="_blank" rel="noopener noreferrer">Get directions ↗</a><a className="text-link" href={storeProfile.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp {storeProfile.whatsappDisplay} ↗</a></div></div><div className="visit-photo"><SmartImage src="https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=1200&q=90" alt="Warm café interior" loading="lazy" /><div className="visit-photo-caption"><strong>Paras Confectionary</strong><span>A little corner of happiness</span></div></div></div></section>
  </main>;
}
