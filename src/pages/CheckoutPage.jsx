import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatPrice } from "../data/products.js";
import SmartImage from "../components/SmartImage.jsx";
import { storeProfile } from "../data/store.js";
import { isPastVisitTime } from "../data/orderRules.js";
import { api } from "../services/api.js";

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const today = localDateString();
const initialForm = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  landmark: "",
  city: "",
  state: "Uttar Pradesh",
  pincode: "",
  tableNumber: "",
  guests: "2",
  visitDate: today,
  visitTime: "",
  whatsappOptIn: false,
};
const visitTimes = ["10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM", "07:00 PM", "08:00 PM"];

function validateIndianMobile(value) {
  const digits = value.replace(/\D/g, "");
  const mobile = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(mobile);
}

export default function CheckoutPage({ cart, availability = {}, inventory = {}, subtotal, delivery, total, catalogLoaded, onPlaceOrder }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({ ...initialForm, visitDate: localDateString() }));
  const [orderType, setOrderType] = useState("delivery");
  const [payment, setPayment] = useState("cod");
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [accountPrefillError, setAccountPrefillError] = useState("");
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [placing, setPlacing] = useState(false);
  const [tableLookup, setTableLookup] = useState({ key: "", tables: [], error: "" });
  const idempotencyKey = useRef("");
  const itemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const requestedByProduct = cart.reduce((totals, item) => {
    totals[item.id] = (totals[item.id] || 0) + Number(item.quantity || 0);
    return totals;
  }, {});
  const unavailableItems = cart.filter((item) => availability[item.id] === false || requestedByProduct[item.id] > Number(inventory[item.id] ?? 0));
  const orderTotal = orderType === "delivery" ? total : subtotal;
  const today = localDateString();
  const tableQueryKey = orderType === "dine-in" && form.visitDate && form.visitTime
    ? `${form.visitDate}|${form.visitTime}|${form.guests}`
    : "";
  const tableLookupForRequest = tableLookup.key === tableQueryKey ? tableLookup : null;
  const tableAvailabilityLoaded = Boolean(tableLookupForRequest);
  const tableAvailabilityError = tableLookupForRequest?.error || "";
  const availableTableNumbers = useMemo(
    () => new Set((tableLookupForRequest?.tables || []).map((item) => item.number)),
    [tableLookupForRequest],
  );

  useEffect(() => {
    let active = true;
    api.auth.me()
      .then(({ user }) => user?.role === "customer" ? api.auth.addresses() : null)
      .then((result) => {
        if (!active || !result) return;
        setSavedAddresses(result.addresses);
        const preferred = result.addresses.find((address) => address.isDefault);
        if (!preferred) return;
        setSelectedAddressId(preferred.id);
        setForm((current) => ({
          ...current,
          fullName: current.fullName || preferred.recipientName,
          phone: current.phone || preferred.phone,
          address: current.address || preferred.address,
          landmark: current.landmark || preferred.landmark,
          city: current.city || preferred.city,
          state: current.state || preferred.state,
          pincode: current.pincode || preferred.pincode,
        }));
      })
      .catch((error) => {
        if (active && error.status !== 401) setAccountPrefillError("We couldn't load saved account details. You can still enter your details below.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!tableQueryKey) return undefined;
    let active = true;
    api.reservations.availability({
      visitDate: form.visitDate,
      visitTime: form.visitTime,
      guests: form.guests,
    })
      .then(({ tables }) => {
        if (active) setTableLookup({ key: tableQueryKey, tables, error: "" });
      })
      .catch((error) => {
        if (active) setTableLookup({ key: tableQueryKey, tables: [], error: error.message });
      });
    return () => { active = false; };
  }, [tableQueryKey, form.visitDate, form.visitTime, form.guests]);

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => (current[key] ? { ...current, [key]: "" } : current));
  };

  const submit = (event) => {
    event.preventDefault();
    if (placing || !cart.length || unavailableItems.length) return;
    setSubmitError("");

    const nextErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = "Please enter your name.";
    if (!validateIndianMobile(form.phone)) nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = "Enter a valid email address.";

    if (orderType === "delivery") {
      if (!form.address.trim()) nextErrors.address = "Please enter your delivery address.";
      if (!form.city.trim()) nextErrors.city = "Please enter your city.";
      if (!form.state.trim()) nextErrors.state = "Please enter your state.";
      if (!/^\d{6}$/.test(form.pincode.trim())) nextErrors.pincode = "Enter a valid 6-digit PIN code.";
    } else {
      if (!form.tableNumber) nextErrors.tableNumber = "Please choose a table number.";
      if (!form.guests || Number(form.guests) < 1 || Number(form.guests) > 8) nextErrors.guests = "Choose between 1 and 8 guests.";
      if (!form.visitDate || form.visitDate < today) nextErrors.visitDate = "Choose today or a future date.";
      if (!form.visitTime) nextErrors.visitTime = "Choose an arrival time.";
      if (form.visitDate && form.visitTime && isPastVisitTime(form.visitDate, form.visitTime)) nextErrors.visitTime = "Choose a future arrival time.";
      if (form.tableNumber && tableAvailabilityLoaded && !availableTableNumbers.has(form.tableNumber)) nextErrors.tableNumber = "This table is unavailable for the selected time. Choose another table or time.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      document.querySelector(".checkout-form-column [aria-invalid='true']")?.focus();
      return;
    }

    if (!catalogLoaded) {
      setSubmitError("The store is reconnecting. Please try placing your order again in a moment.");
      return;
    }
    setPlacing(true);
    if (!idempotencyKey.current) {
      idempotencyKey.current = window.crypto?.randomUUID?.()
        || `order-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    }
    onPlaceOrder({
      customer: {
        name: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        whatsappOptIn: form.whatsappOptIn,
      },
      orderType,
      payment,
      ...(orderType === "delivery" ? { deliveryAddress: {
        address: form.address.trim(),
        landmark: form.landmark.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      } } : { dineIn: {
        tableNumber: form.tableNumber,
        guests: Number(form.guests),
        visitDate: form.visitDate,
        visitTime: form.visitTime,
      } }),
    }, idempotencyKey.current)
      .then((order) => {
        if (order?.id) navigate(`/orders/${order.id}`);
        else setSubmitError("The order was not confirmed. Your bag is still available; please try again.");
      })
      .catch((error) => setSubmitError(error.message || "The order could not be placed. Please try again."))
      .finally(() => setPlacing(false));
  };

  if (!cart.length) {
    return <main className="empty-cart page-width">
      <div className="empty-bag-icon" aria-hidden="true">✧</div>
      <h1>Your bag is <em>waiting.</em></h1>
      <p>Add something lovely before checking out.</p>
      <Link to="/categories" className="button button-gold">Explore the menu ↗</Link>
    </main>;
  }

  return (
    <main className="checkout-page section-pad">
      <div className="page-width">
        <div className="checkout-heading">
          <div>
            <span className="eyebrow"><i /> ALMOST YOURS</span>
            <h1>Make it <em>official.</em></h1>
            <p>Choose how you'd like to enjoy your Paras favourites.</p>
          </div>
          <Link to="/cart" className="text-link">← Back to your bag</Link>
        </div>

        <form className="checkout-layout" onSubmit={submit} noValidate>
          <div className="checkout-form-column">
            {unavailableItems.length > 0 && (
              <div className="cart-unavailable-warning" role="alert">
                <strong>Unavailable items in your bag.</strong>
                <span>Please return to your bag and remove: {unavailableItems.map((item) => item.name).join(", ")}.</span>
                <Link to="/cart">Review your bag ↗</Link>
              </div>
            )}

            <section className="checkout-section-card" aria-labelledby="checkout-type-heading">
              <div className="checkout-section-title"><span>01</span><div><h2 id="checkout-type-heading">How would you like to enjoy it?</h2><p>Choose your order type</p></div></div>
              <div className="order-type-options" role="group" aria-label="Order type">
                <button type="button" className={orderType === "delivery" ? "selected" : ""} aria-pressed={orderType === "delivery"} onClick={() => setOrderType("delivery")}>
                  <span className="order-type-icon" aria-hidden="true">⌂</span><strong>Home delivery</strong><small>Freshness at your doorstep</small>
                </button>
                <button type="button" className={orderType === "dine-in" ? "selected" : ""} aria-pressed={orderType === "dine-in"} onClick={() => setOrderType("dine-in")}>
                  <span className="order-type-icon" aria-hidden="true">◷</span><strong>Dine-in</strong><small>Enjoy it at our café</small>
                </button>
              </div>
            </section>

            <section className="checkout-section-card" aria-labelledby="checkout-customer-heading">
              <div className="checkout-section-title"><span>02</span><div><h2 id="checkout-customer-heading">{orderType === "delivery" ? "Who are we making it for?" : "Who should we expect?"}</h2><p>Customer details</p></div></div>
              {accountPrefillError && <p className="checkout-account-hint" role="status">{accountPrefillError}</p>}
              <div className="form-grid">
                <label className="form-field full-field" htmlFor="checkout-name">Full name
                  <input id="checkout-name" value={form.fullName} onChange={(event) => update("fullName", event.target.value)} placeholder="Your name" autoComplete="name" aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? "error-fullName" : undefined} />
                  {errors.fullName && <small className="field-error" id="error-fullName">{errors.fullName}</small>}
                </label>
                <label className="form-field" htmlFor="checkout-phone">Mobile number
                  <input id="checkout-phone" value={form.phone} onChange={(event) => update("phone", event.target.value.replace(/[^\d+ ()-]/g, "").slice(0, 18))} placeholder="10-digit mobile number" inputMode="tel" autoComplete="tel" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "error-phone" : undefined} />
                  {errors.phone && <small className="field-error" id="error-phone">{errors.phone}</small>}
                </label>
                <label className="form-field" htmlFor="checkout-email">Email <span>OPTIONAL</span>
                  <input id="checkout-email" value={form.email} onChange={(event) => update("email", event.target.value)} placeholder="you@example.com" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "error-email" : undefined} />
                  {errors.email && <small className="field-error" id="error-email">{errors.email}</small>}
                </label>
              </div>
              <label className="checkout-whatsapp-consent"><input type="checkbox" checked={form.whatsappOptIn} onChange={(event) => update("whatsappOptIn", event.target.checked)} /><span>Send me order updates on WhatsApp. Optional; we will only message you if you opt in.</span></label>
            </section>

            {orderType === "delivery" ? (
              <section className="checkout-section-card" aria-labelledby="checkout-delivery-heading">
                <div className="checkout-section-title"><span>03</span><div><h2 id="checkout-delivery-heading">Where should we send the sweetness?</h2><p>Delivery details</p></div></div>
                {savedAddresses.length > 0 && <label className="form-field checkout-saved-address" htmlFor="checkout-saved-address">Use a saved address
                  <select id="checkout-saved-address" value={selectedAddressId} onChange={(event) => {
                    const selected = savedAddresses.find((address) => address.id === event.target.value);
                    setSelectedAddressId(event.target.value);
                    if (selected) setForm((current) => ({
                      ...current,
                      fullName: selected.recipientName,
                      phone: selected.phone,
                      address: selected.address,
                      landmark: selected.landmark,
                      city: selected.city,
                      state: selected.state,
                      pincode: selected.pincode,
                    }));
                    else setForm((current) => ({
                      ...current,
                      address: "",
                      landmark: "",
                      city: "",
                      state: "Uttar Pradesh",
                      pincode: "",
                    }));
                  }}>
                    <option value="">Enter a different address</option>
                    {savedAddresses.map((address) => <option key={address.id} value={address.id}>{address.label} · {address.address}, {address.city}</option>)}
                  </select>
                </label>}
                <div className="form-grid">
                  <label className="form-field full-field" htmlFor="checkout-address">Delivery address
                    <textarea id="checkout-address" value={form.address} onChange={(event) => update("address", event.target.value)} rows="3" placeholder="House number, street, area" autoComplete="street-address" aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "error-address" : undefined} />
                    {errors.address && <small className="field-error" id="error-address">{errors.address}</small>}
                  </label>
                  <label className="form-field" htmlFor="checkout-landmark">Landmark <span>OPTIONAL</span>
                    <input id="checkout-landmark" value={form.landmark} onChange={(event) => update("landmark", event.target.value)} placeholder="Near..." />
                  </label>
                  <label className="form-field" htmlFor="checkout-city">City
                    <input id="checkout-city" value={form.city} onChange={(event) => update("city", event.target.value)} placeholder="Your city" autoComplete="address-level2" aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? "error-city" : undefined} />
                    {errors.city && <small className="field-error" id="error-city">{errors.city}</small>}
                  </label>
                  <label className="form-field" htmlFor="checkout-state">State
                    <input id="checkout-state" value={form.state} onChange={(event) => update("state", event.target.value)} autoComplete="address-level1" aria-invalid={Boolean(errors.state)} aria-describedby={errors.state ? "error-state" : undefined} />
                    {errors.state && <small className="field-error" id="error-state">{errors.state}</small>}
                  </label>
                  <label className="form-field" htmlFor="checkout-pincode">PIN code
                    <input id="checkout-pincode" value={form.pincode} onChange={(event) => update("pincode", event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit PIN code" inputMode="numeric" autoComplete="postal-code" aria-invalid={Boolean(errors.pincode)} aria-describedby={errors.pincode ? "error-pincode" : undefined} />
                    {errors.pincode && <small className="field-error" id="error-pincode">{errors.pincode}</small>}
                  </label>
                </div>
              </section>
            ) : (
              <section className="checkout-section-card" aria-labelledby="checkout-dinein-heading">
                <div className="checkout-section-title"><span>03</span><div><h2 id="checkout-dinein-heading">Plan your café visit</h2><p>Choose a table and arrival time</p></div></div>
                <div className="form-grid">
                  <label className="form-field" htmlFor="checkout-table">Table number
                    <select id="checkout-table" value={form.tableNumber} onChange={(event) => update("tableNumber", event.target.value)} aria-invalid={Boolean(errors.tableNumber)} aria-describedby={errors.tableNumber ? "error-tableNumber" : undefined}>
                      <option value="">Choose a table</option>
                      {Array.from({ length: 12 }, (_, index) => `Table ${String(index + 1).padStart(2, "0")}`).map((table) => {
                        const unavailable = tableAvailabilityLoaded && !availableTableNumbers.has(table);
                        return <option key={table} value={table} disabled={unavailable}>{table}{unavailable ? " · Unavailable" : ""}</option>;
                      })}
                    </select>
                    {errors.tableNumber && <small className="field-error" id="error-tableNumber">{errors.tableNumber}</small>}
                  </label>
                  <label className="form-field" htmlFor="checkout-guests">Guests
                    <select id="checkout-guests" value={form.guests} onChange={(event) => update("guests", event.target.value)} aria-invalid={Boolean(errors.guests)} aria-describedby={errors.guests ? "error-guests" : undefined}>
                      {Array.from({ length: 8 }, (_, index) => String(index + 1)).map((value) => <option key={value} value={value}>{value} {value === "1" ? "guest" : "guests"}</option>)}
                    </select>
                    {errors.guests && <small className="field-error" id="error-guests">{errors.guests}</small>}
                  </label>
                  <label className="form-field" htmlFor="checkout-date">Visit date
                    <input id="checkout-date" type="date" min={today} value={form.visitDate} onChange={(event) => update("visitDate", event.target.value)} aria-invalid={Boolean(errors.visitDate)} aria-describedby={errors.visitDate ? "error-visitDate" : undefined} />
                    {errors.visitDate && <small className="field-error" id="error-visitDate">{errors.visitDate}</small>}
                  </label>
                  <label className="form-field" htmlFor="checkout-time">Arrival time
                    <select id="checkout-time" value={form.visitTime} onChange={(event) => update("visitTime", event.target.value)} aria-invalid={Boolean(errors.visitTime)} aria-describedby={errors.visitTime ? "error-visitTime" : undefined}>
                      <option value="">Choose a time</option>
                      {visitTimes.map((time) => {
                        const [timePart, meridiem] = time.split(" ");
                        const [hourText, minuteText] = timePart.split(":");
                        let hour = Number(hourText) % 12;
                        if (meridiem === "PM") hour += 12;
                        const now = new Date();
                        const pastToday = form.visitDate === today && hour * 60 + Number(minuteText) <= now.getHours() * 60 + now.getMinutes();
                        return <option key={time} value={time} disabled={pastToday}>{time}{pastToday ? " · Past" : ""}</option>;
                      })}
                    </select>
                    {errors.visitTime && <small className="field-error" id="error-visitTime">{errors.visitTime}</small>}
                  </label>
                </div>
                <div className="checkout-store-location"><strong>Paras Confectionary</strong><span>{storeProfile.address}</span><small>{tableAvailabilityError || (tableAvailabilityLoaded ? "Table availability is checked against the live store reservation system." : "Choose a visit date and time to check live table availability.")}</small></div>
              </section>
            )}

            <section className="checkout-section-card" aria-labelledby="checkout-payment-heading">
              <div className="checkout-section-title"><span>04</span><div><h2 id="checkout-payment-heading">How would you like to pay?</h2><p>Choose a payment preference</p></div></div>
              <div className="payment-options">
                {[
                  { value: "cod", label: orderType === "delivery" ? "Cash on delivery" : "Pay at the café", note: orderType === "delivery" ? "Pay when your order arrives" : "Settle your bill during your visit", icon: "₹" },
                ].map((item) => (
                  <label key={item.value} className={payment === item.value ? "selected" : ""}>
                    <input type="radio" name="payment" value={item.value} checked={payment === item.value} onChange={() => setPayment(item.value)} />
                    <span className="payment-icon" aria-hidden="true">{item.icon}</span>
                    <span><strong>{item.label}</strong><small>{item.note}</small></span>
                    <i aria-hidden="true" />
                  </label>
                ))}
              </div>
            </section>

          </div>

          <aside className="checkout-order-card">
            <span className="eyebrow"><i /> YOUR LITTLE ORDER</span>
            <h2>Order summary</h2>
            <div className="checkout-mini-items">
              {cart.map((item) => (
                <div className="checkout-mini-item" key={item.itemKey}>
                  <SmartImage src={item.image} alt={item.name} sizes="55px" />
                  <div><strong>{item.name}</strong><small>{item.quantity} × {item.variant || item.weight}</small></div>
                  <b>{formatPrice(item.price * item.quantity)}</b>
                </div>
              ))}
            </div>
            <div className="summary-line"><span>Subtotal · {itemCount} items</span><strong>{formatPrice(subtotal)}</strong></div>
            {orderType === "delivery" && <div className="summary-line"><span>Delivery</span><strong>{delivery ? formatPrice(delivery) : "COMPLIMENTARY"}</strong></div>}
            <div className="summary-total"><span>Total payable</span><strong>{formatPrice(orderTotal)}</strong></div>
            {submitError && <p className="checkout-submit-error" role="alert">{submitError}</p>}
            <button className="button button-gold checkout-place-button" type="submit" disabled={placing || unavailableItems.length > 0}>
              {placing ? "Preparing your order…" : `Place order · ${formatPrice(orderTotal)}`} <span>↗</span>
            </button>
            <p className="summary-secure">✦ &nbsp; After placing your order, you can review and send its details to Paras on WhatsApp.</p>
            <div className="checkout-store-contact">
              <strong>{storeProfile.name}</strong>
              <span>Owner: {storeProfile.owner}</span>
              <span>{storeProfile.address}</span>
              <a href={storeProfile.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp · {storeProfile.whatsappDisplay} ↗</a>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
