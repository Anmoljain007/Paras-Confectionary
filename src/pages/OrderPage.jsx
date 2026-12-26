import { Link } from "react-router-dom";
import { formatPrice } from "../data/products.js";
import SmartImage from "../components/SmartImage.jsx";
import { buildWhatsAppOrderUrl } from "../services/whatsappOrders.js";
import { storeProfile } from "../data/store.js";

const stages = ["Received", "Confirmed", "Preparing", "Ready", "Completed"];
const formatDate = (value) => {
  if (!value) return "Not recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not recorded" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

export default function OrderPage({ order, loading = false, error = "", onCancel }) {
  if (loading && !order) {
    return <main className="not-found page-width"><p role="status">Loading your order…</p></main>;
  }
  if (!order) {
    return (
      <main className="not-found page-width">
        <span aria-hidden="true">✦</span>
        <h1>We couldn't find that order.</h1>
        <p>{error || "Check the order number and try again, or return to the menu."}</p>
        <Link to="/categories" className="button button-gold">Explore the menu ↗</Link>
      </main>
    );
  }

  const status = order.status || "Received";
  const isDineIn = order.orderType === "dine-in";
  const isCancelled = status === "Cancelled";
  const current = Math.max(0, stages.indexOf(status));
  const dineIn = order.dineIn || {};
  const tableNumber = dineIn.tableNumber || dineIn.table || "Not recorded";
  const items = Array.isArray(order.items) ? order.items : [];
  const whatsappOrderUrl = items.length ? buildWhatsAppOrderUrl(order) : storeProfile.whatsappUrl;

  return (
    <main className="order-page section-pad">
      <div className="page-width order-page-inner">
        <div className="order-success-mark" aria-hidden="true">✓</div>
        <span className="eyebrow"><i /> ORDER RECEIVED</span>
        <h1>Thank you, <em>{order.customer?.name?.trim().split(" ")[0] || "sweet one"}.</em></h1>
        <p className="order-intro">Your order details are ready. Keep your order number handy if you need to contact the store.</p>

        <section className="order-reference-card" aria-label="Order summary details">
          <div><span>ORDER NUMBER</span><strong>{order.id}</strong></div>
          <div><span>PLACED ON</span><strong>{formatDate(order.createdAt)}</strong></div>
          <div><span>ORDER TOTAL</span><strong>{formatPrice(order.total)}</strong></div>
        </section>
        {order.statusCode && ["RECEIVED", "CONFIRMED"].includes(order.statusCode) && onCancel && (
          <button className="order-cancel-button" type="button" onClick={() => onCancel(order.id)}>Cancel this order</button>
        )}

        <section className="order-tracking-card" aria-labelledby="order-journey-heading">
          <div className="order-tracking-heading">
            <div><span className="eyebrow"><i /> ORDER JOURNEY</span><h2 id="order-journey-heading">{isCancelled ? "This order was cancelled" : "A little sweetness is on its way."}</h2></div>
            <span className={`order-status-pill status-${String(order.status || "Received").toLowerCase()}`}>{order.status || "Received"}</span>
          </div>
          {!isCancelled ? (
            <ol className="order-timeline" aria-label="Order progress">
              {stages.map((stage, index) => {
                const historyEntry = order.history?.find((entry) => entry.status === stage);
                const completed = index <= current;
                return (
                  <li className={`order-timeline-step ${completed ? "is-done" : ""}`} key={stage}>
                    <span className="timeline-dot" aria-hidden="true">{index < current ? "✓" : index + 1}</span>
                    <strong>{stage}</strong>
                    <small>{historyEntry?.time ? formatDate(historyEntry.time) : index === current ? "Current status" : "Awaiting update"}</small>
                  </li>
                );
              })}
            </ol>
          ) : <p className="order-cancelled-note">This order was cancelled. Reserved stock has been returned.</p>}
        </section>

        <div className="order-summary-layout">
          <section className="order-items-card" aria-labelledby="order-items-heading">
            <span className="eyebrow"><i /> YOUR SELECTION</span>
            <h2 id="order-items-heading">Order details</h2>
            {items.map((item, index) => (
              <div className="order-line-item" key={`${item.id}-${item.variant || "default"}-${index}`}>
                <SmartImage src={item.image} alt={item.name} sizes="54px" />
                <div><strong>{item.name}</strong><small>{item.variant || item.weight} · Qty {item.quantity}</small></div>
                <b>{formatPrice(Number(item.price || 0) * Number(item.quantity || 0))}</b>
              </div>
            ))}
            <div className="summary-line"><span>Subtotal</span><strong>{formatPrice(order.subtotal ?? order.total)}</strong></div>
            {order.orderType === "delivery" && <div className="summary-line"><span>Delivery</span><strong>{order.delivery ? formatPrice(order.delivery) : "Complimentary"}</strong></div>}
            <div className="summary-total"><span>Total</span><strong>{formatPrice(order.total)}</strong></div>
          </section>

          <aside className="order-method-card" aria-labelledby="order-method-heading">
            <span className="eyebrow"><i /> {isDineIn ? "DINE-IN VISIT" : "DELIVERY DETAILS"}</span>
            <h2 id="order-method-heading">{isDineIn ? "See you soon." : "Made for your doorstep."}</h2>
            {isDineIn ? (
              <>
                <p><strong>Table:</strong> {tableNumber}</p>
                <p><strong>Guests:</strong> {dineIn.guests || "Not recorded"}</p>
                <p><strong>Date:</strong> {dineIn.visitDate || "Not recorded"}</p>
                <p><strong>Arrival:</strong> {dineIn.visitTime || "Not recorded"}</p>
              </>
            ) : (
              <>
                <p><strong>Address:</strong> {order.deliveryAddress?.address || "Not recorded"}</p>
                {order.deliveryAddress?.landmark && <p><strong>Landmark:</strong> {order.deliveryAddress.landmark}</p>}
                <p>{[order.deliveryAddress?.city, order.deliveryAddress?.state, order.deliveryAddress?.pincode].filter(Boolean).join(" — ") || "Address details not recorded"}</p>
              </>
            )}
            <p><strong>Contact:</strong> {order.customer?.phone || "Not recorded"}</p>
            <p><strong>Payment method:</strong> {order.payment === "cod" ? (isDineIn ? "Pay at café" : "Cash on delivery") : `${String(order.payment || "unknown").toUpperCase()} · payment pending`}</p>
          </aside>
        </div>

        <section className="order-whatsapp-card" aria-labelledby="order-whatsapp-title">
          <div><span className="eyebrow"><i /> SEND YOUR ORDER TO THE STORE</span><h2 id="order-whatsapp-title">Share your order on <em>WhatsApp.</em></h2><p>WhatsApp will open with your order number, items, total and the customer details you provided. Review the message and tap Send to notify {storeProfile.name}.</p><small>Sent to {storeProfile.whatsappDisplay}. Your details are shared only when you choose to send the message.</small></div>
          <a className="button button-whatsapp" href={whatsappOrderUrl} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">◉</span> {items.length ? "Send order details on WhatsApp ↗" : "Contact Paras on WhatsApp ↗"}</a>
        </section>
        <div className="order-page-actions">
          <Link to="/categories" className="button button-gold">Continue exploring <span>↗</span></Link>
          <Link to="/orders" className="text-link">My orders <span>↗</span></Link>
          <button type="button" className="text-link print-order" onClick={() => window.print()}>Print receipt ↗</button>
        </div>
      </div>
    </main>
  );
}
