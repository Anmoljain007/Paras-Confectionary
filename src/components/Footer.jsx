import { Link } from "react-router-dom";
import { storeProfile } from "../data/store.js";

export default function Footer() {
  return <footer className="site-footer" id="footer-visit">
    <div className="footer-top page-width">
      <div className="footer-brand-block">
        <span className="footer-mark">P<span>✦</span></span>
        <p className="footer-wordmark">Paras</p>
        <p className="footer-submark">C O N F E C T I O N A R Y</p>
        <p className="footer-motto">Sweetness with pure intentions.</p>
      </div>
      <div className="footer-column"><span className="footer-label">EXPLORE</span><Link to="/">Home</Link><Link to="/categories">Our Menu</Link><Link to="/#story">Our Story</Link><Link to="/cart">Your Bag</Link><Link to="/wishlist">Saved favourites</Link><Link to="/orders">My Orders</Link></div>
      <div className="footer-column"><span className="footer-label">FOR YOUR MOMENTS</span><span>Custom cakes</span><span>Celebration treats</span><span>Gift-ready boxes</span><span>Freshly baked favourites</span></div>
      <div className="footer-note"><span className="footer-label">VISIT PARAS</span><address>{storeProfile.address}</address><p className="footer-owner">Owner: {storeProfile.owner}</p><a className="footer-whatsapp" href={storeProfile.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp orders · {storeProfile.whatsappDisplay} ↗</a><a className="social-link" href={storeProfile.mapUrl} target="_blank" rel="noopener noreferrer">GET DIRECTIONS ↗</a></div>
    </div>
    <div className="footer-bottom page-width"><span>© {new Date().getFullYear()} Paras Confectionary. All rights reserved.</span><span>BAKED WITH <b>♥</b> IN INDIA</span></div>
  </footer>;
}
