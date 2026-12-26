import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api.js";

const emptyAddress = {
  label: "Home",
  recipientName: "",
  phone: "",
  address: "",
  landmark: "",
  city: "",
  state: "Uttar Pradesh",
  pincode: "",
  isDefault: false,
};

function addressLines(address) {
  return [
    address.address,
    address.landmark,
    [address.city, address.state, address.pincode].filter(Boolean).join(", "),
  ].filter(Boolean);
}

export default function AccountPage() {
  const [user, setUser] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [status, setStatus] = useState("loading");
  const [mode, setMode] = useState("login");
  const [authForm, setAuthForm] = useState({ identifier: "", name: "", email: "", phone: "", password: "" });
  const [profile, setProfile] = useState({ name: "", email: "", phone: "" });
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAddresses = useCallback(async () => {
    const result = await api.auth.addresses();
    setAddresses(result.addresses);
  }, []);

  useEffect(() => {
    let active = true;
    api.auth.me()
      .then(async ({ user: currentUser }) => {
        if (!active) return;
        if (currentUser) {
          setUser(currentUser);
          setProfile({ name: currentUser.name, email: currentUser.email, phone: currentUser.phone });
          if (currentUser.role === "customer") await loadAddresses();
        }
        if (active) setStatus("ready");
      })
      .catch((loadError) => {
        if (!active) return;
        if (loadError.status === 401) setStatus("ready");
        else {
          setError(loadError.message);
          setStatus("error");
        }
      });
    return () => { active = false; };
  }, [loadAddresses]);

  const updateAuth = (key, value) => setAuthForm((current) => ({ ...current, [key]: value }));
  const updateProfile = (key, value) => setProfile((current) => ({ ...current, [key]: value }));
  const updateAddress = (key, value) => setAddressForm((current) => ({ ...current, [key]: value }));

  const authenticate = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = mode === "register"
        ? await api.auth.register({
          name: authForm.name.trim(),
          email: authForm.email.trim(),
          phone: authForm.phone.trim(),
          password: authForm.password,
        })
        : await api.auth.login({ identifier: authForm.identifier.trim(), password: authForm.password });
      setUser(result.user);
      setProfile({ name: result.user.name, email: result.user.email, phone: result.user.phone });
      if (result.user.role === "customer") await loadAddresses();
      setMessage("You are signed in.");
    } catch (authError) {
      setError(authError.message);
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await api.auth.updateProfile(profile);
      setUser(result.user);
      setMessage("Your account details were updated.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const addAddress = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await api.auth.createAddress(addressForm);
      await loadAddresses();
      setAddressForm(emptyAddress);
      setMessage("Your address was saved.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const removeAddress = async (id) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await api.auth.deleteAddress(id);
      await loadAddresses();
      setMessage("The address was removed.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    setSaving(true);
    setError("");
    try {
      await api.auth.logout();
      setUser(null);
      setAddresses([]);
      setMessage("You are signed out.");
    } catch (signOutError) {
      setError(signOutError.message);
    } finally {
      setSaving(false);
    }
  };

  if (status === "loading") {
    return <main className="account-page section-pad"><div className="page-width"><p role="status">Checking your account…</p></div></main>;
  }

  return (
    <main className="account-page section-pad">
      <div className="page-width">
        <div className="cart-page-heading">
          <div><span className="eyebrow"><i /> YOUR PARAS ACCOUNT</span><h1>Made for <em>you.</em></h1><p>Manage your details and saved delivery addresses.</p></div>
          <Link to="/orders" className="text-link">View your orders ↗</Link>
        </div>
        {error && <p className="account-feedback is-error" role="alert">{error}</p>}
        {message && <p className="account-feedback" role="status">{message}</p>}
        {status === "error" ? (
          <section className="account-card"><p>We couldn't check your sign-in. Please try again.</p><button className="button button-gold" type="button" onClick={() => window.location.reload()}>Retry</button></section>
        ) : !user ? (
          <section className="account-card" aria-labelledby="account-auth-heading">
            <div className="account-tabs" role="group" aria-label="Account access">
              <button type="button" aria-pressed={mode === "login"} onClick={() => { setMode("login"); setError(""); }}>Sign in</button>
              <button type="button" aria-pressed={mode === "register"} onClick={() => { setMode("register"); setError(""); }}>Create account</button>
            </div>
            <h2 id="account-auth-heading">{mode === "register" ? "A little more personal." : "Welcome back."}</h2>
            <form className="account-form" onSubmit={authenticate}>
              {mode === "register" ? (
                <>
                  <label className="form-field">Full name<input autoComplete="name" required minLength="2" maxLength="80" value={authForm.name} onChange={(event) => updateAuth("name", event.target.value)} /></label>
                  <label className="form-field">Email<input type="email" autoComplete="email" required maxLength="254" value={authForm.email} onChange={(event) => updateAuth("email", event.target.value)} /></label>
                  <label className="form-field">Mobile number<input type="tel" autoComplete="tel" required minLength="10" maxLength="24" value={authForm.phone} onChange={(event) => updateAuth("phone", event.target.value)} /></label>
                </>
              ) : (
                <label className="form-field">Email or mobile number<input autoComplete="username" required value={authForm.identifier} onChange={(event) => updateAuth("identifier", event.target.value)} /></label>
              )}
              <label className="form-field">Password<input type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} required minLength={mode === "register" ? 12 : undefined} maxLength="128" value={authForm.password} onChange={(event) => updateAuth("password", event.target.value)} /></label>
              {mode === "register" && <p className="account-hint">Use at least 12 characters. We never store your password in the browser.</p>}
              <button className="button button-gold" type="submit" disabled={saving}>{saving ? "Please wait…" : mode === "register" ? "Create my account ↗" : "Sign in ↗"}</button>
            </form>
          </section>
        ) : user.role !== "customer" ? (
          <section className="account-card"><p>This account is for store management. Customer profile and address tools are available to customer accounts only.</p><button className="button button-gold" type="button" disabled={saving} onClick={signOut}>Sign out</button></section>
        ) : (
          <div className="account-grid">
            <section className="account-card" aria-labelledby="account-profile-heading">
              <div className="account-card-heading"><div><span className="eyebrow"><i /> ACCOUNT DETAILS</span><h2 id="account-profile-heading">Your details</h2></div><button className="account-quiet-button" type="button" disabled={saving} onClick={signOut}>Sign out</button></div>
              <form className="account-form" onSubmit={saveProfile}>
                <label className="form-field">Full name<input autoComplete="name" required minLength="2" maxLength="80" value={profile.name} onChange={(event) => updateProfile("name", event.target.value)} /></label>
                <label className="form-field">Email<input type="email" autoComplete="email" required maxLength="254" value={profile.email} onChange={(event) => updateProfile("email", event.target.value)} /></label>
                <label className="form-field">Mobile number<input type="tel" autoComplete="tel" required minLength="10" maxLength="24" value={profile.phone} onChange={(event) => updateProfile("phone", event.target.value)} /></label>
                <button className="button button-gold" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
              </form>
            </section>
            <section className="account-card" aria-labelledby="account-addresses-heading">
              <div className="account-card-heading"><div><span className="eyebrow"><i /> YOUR ADDRESSES</span><h2 id="account-addresses-heading">Saved for later</h2></div></div>
              {addresses.length > 0 && <div className="account-address-list">{addresses.map((address) => (
                <article className="account-address" key={address.id}>
                  <div><strong>{address.label}{address.isDefault ? " · Default" : ""}</strong><p>{address.recipientName} · {address.phone}</p>{addressLines(address).map((line) => <p key={line}>{line}</p>)}</div>
                  <button type="button" className="account-quiet-button" disabled={saving} onClick={() => removeAddress(address.id)}>Remove</button>
                </article>
              ))}</div>}
              <form className="account-form" onSubmit={addAddress}>
                <h3>Add an address</h3>
                <div className="account-address-fields">
                  <label className="form-field">Label<input required maxLength="40" value={addressForm.label} onChange={(event) => updateAddress("label", event.target.value)} /></label>
                  <label className="form-field">Recipient<input autoComplete="name" required minLength="2" value={addressForm.recipientName} onChange={(event) => updateAddress("recipientName", event.target.value)} /></label>
                  <label className="form-field">Mobile number<input type="tel" autoComplete="tel" required minLength="10" value={addressForm.phone} onChange={(event) => updateAddress("phone", event.target.value)} /></label>
                  <label className="form-field account-address-wide">Address<textarea autoComplete="street-address" required minLength="3" rows="2" value={addressForm.address} onChange={(event) => updateAddress("address", event.target.value)} /></label>
                  <label className="form-field">Landmark<input value={addressForm.landmark} onChange={(event) => updateAddress("landmark", event.target.value)} /></label>
                  <label className="form-field">City<input autoComplete="address-level2" required minLength="2" value={addressForm.city} onChange={(event) => updateAddress("city", event.target.value)} /></label>
                  <label className="form-field">State<input autoComplete="address-level1" required minLength="2" value={addressForm.state} onChange={(event) => updateAddress("state", event.target.value)} /></label>
                  <label className="form-field">PIN code<input autoComplete="postal-code" inputMode="numeric" required pattern="[0-9]{6}" value={addressForm.pincode} onChange={(event) => updateAddress("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))} /></label>
                </div>
                <button className="button button-gold" type="submit" disabled={saving}>{saving ? "Saving…" : "Save address"}</button>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
