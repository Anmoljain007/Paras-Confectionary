import { Link } from "react-router-dom";
import { storeProfile } from "../data/store.js";

export default function AdminAccessPage() {
  return (
    <main className="admin-login-page admin-access-page">
      <section className="admin-login-card" aria-labelledby="admin-access-title">
        <Link to="/" className="admin-login-brand" aria-label="Return to Paras Confectionary">
          <span className="admin-brand-mark">P</span>
          <span><strong>PARAS</strong><small>CONFECTIONARY</small></span>
        </Link>
        <span className="eyebrow"><i /> STORE MANAGEMENT</span>
        <h1 id="admin-access-title">Administrator <em>access.</em></h1>
        <p className="admin-login-intro">Store management access is available through the private administrator service. Contact the store owner to request access.</p>
        <div className="admin-access-owner">
          <strong>{storeProfile.owner}</strong>
          <span>{storeProfile.address}</span>
        </div>
        <Link to="/" className="button button-gold admin-login-submit">Return to the store <span>↗</span></Link>
      </section>
    </main>
  );
}
