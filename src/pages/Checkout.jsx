import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Checkout({ cart, cartCount, onOrderPlaced }) {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    pincode: "",
  });

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const delivery = subtotal === 0 || subtotal >= 999 ? 0 : 50;
  const total = subtotal + delivery;

  if (!cart.length && !submitted) {
    return (
      <div className="checkout-page">
        <div className="checkout-empty">
          <span>🛒</span>
          <h1>Your cart is empty</h1>
          <p>Add some Paras favourites before checking out.</p>
          <Link to="/" className="primary-button">Continue Shopping</Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="checkout-page">
        <div className="order-success">
          <div className="success-icon">✓</div>
          <p className="checkout-kicker">ORDER CONFIRMED</p>
          <h1>Thank you, {form.name || "for your order"}!</h1>
          <p>Your order has been placed successfully. We’ll prepare your treats fresh.</p>
          <button className="primary-button" onClick={() => navigate("/")}>Back to Shop</button>
        </div>
      </div>
    );
  }

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const placeOrder = (event) => {
    event.preventDefault();
    if (Object.values(form).some((value) => !value.trim())) return;
    onOrderPlaced();
    setSubmitted(true);
  };

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <div className="checkout-header">
          <Link to="/" className="checkout-brand">🍰 Paras Confectionary</Link>
          <Link to="/cart" className="checkout-cart">Cart · {cartCount}</Link>
        </div>

        <div className="checkout-grid">
          <form className="checkout-form-card" onSubmit={placeOrder}>
            <p className="checkout-kicker">SECURE CHECKOUT</p>
            <h1>Complete your order</h1>
            <p className="checkout-muted">Enter your delivery details. Payment can be connected later.</p>

            <div className="checkout-form-grid">
              <label>Full name<input required value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Your name" /></label>
              <label>Phone number<input required value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="10-digit mobile number" inputMode="numeric" /></label>
              <label className="full">Delivery address<textarea required value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="House / street / locality" rows="3" /></label>
              <label>City<input required value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Meerut" /></label>
              <label>PIN code<input required value={form.pincode} onChange={(e) => update("pincode", e.target.value)} placeholder="250001" inputMode="numeric" /></label>
            </div>

            <div className="payment-note">
              <strong>💳 Payment</strong>
              <span>Cash on delivery / payment gateway can be connected here.</span>
            </div>

            <button className="checkout-submit" type="submit">Place Order · ₹{total}</button>
          </form>

          <aside className="checkout-summary">
            <p className="checkout-kicker">YOUR ORDER</p>
            <h2>Order summary</h2>
            <div className="checkout-items">
              {cart.map((item) => (
                <div className="checkout-item" key={item.id}>
                  <img src={item.image} alt={item.name} />
                  <div><strong>{item.name}</strong><span>{item.quantity} × ₹{item.price}</span></div>
                  <b>₹{item.quantity * item.price}</b>
                </div>
              ))}
            </div>
            <div className="checkout-total-row"><span>Subtotal</span><b>₹{subtotal}</b></div>
            <div className="checkout-total-row"><span>Delivery</span><b>{delivery ? `₹${delivery}` : "FREE"}</b></div>
            <div className="checkout-grand-total"><span>Total</span><b>₹{total}</b></div>
            {subtotal < 999 && <p className="checkout-free">Add ₹{999 - subtotal} more for free delivery.</p>}
          </aside>
        </div>
      </div>
    </div>
  );
}
