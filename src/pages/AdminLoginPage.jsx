import { useState } from "react";
import { Link } from "react-router-dom";
import { storeProfile } from "../data/store.js";

export default function AdminLoginPage({ onAuthenticated }) {
  const [adminId, setAdminId] = useState("PARAS-ADMIN-001");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await onAuthenticated(adminId, password);
    } catch (loginError) {
      setError(loginError.message || "The administrator ID or password is incorrect. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <Link to="/" className="admin-login-brand" aria-label="Return to Paras Confectionary">
          <span className="admin-brand-mark">P</span>
          <span><strong>PARAS</strong><small>CONFECTIONARY</small></span>
        </Link>
        <span className="eyebrow"><i /> STORE MANAGEMENT</span>
        <h1 id="admin-login-title">Welcome <em>back.</em></h1>
        <p className="admin-login-intro">Sign in to manage orders, products and store inventory.</p>
        <form onSubmit={submit} className="admin-login-form">
          <label htmlFor="admin-id">Administrator ID</label>
          <input id="admin-id" autoComplete="username" value={adminId} onChange={(event) => setAdminId(event.target.value)} required />
          <label htmlFor="admin-password">Password</label>
          <div className="admin-password-field">
            <input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
          </div>
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          <button className="button button-gold admin-login-submit" type="submit" disabled={submitting || !adminId.trim() || !password}>{submitting ? "Verifying access…" : "Sign in to Admin"}<span>↗</span></button>
        </form>
        <div className="admin-login-footer">
          <span>{storeProfile.address}</span>
          <Link to="/">← Return to storefront</Link>
        </div>
      </section>
    </main>
  );
}
