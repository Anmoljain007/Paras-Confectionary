import { Link } from "react-router-dom";
import { formatPrice } from "../data/products.js";
import SmartImage from "../components/SmartImage.jsx";

const formatOrderDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "Date unavailable";
};

export default function OrdersPage({ orders = [] }) {
  return <main className="orders-history-page section-pad"><div className="page-width"><div className="cart-page-heading"><div><span className="eyebrow"><i /> YOUR PARAS JOURNEY</span><h1>Little moments, <em>remembered.</em></h1><p>A record of your recent Paras orders.</p></div><Link to="/categories" className="text-link">Explore the menu ↗</Link></div>
    {orders.length ? <div className="orders-history-list">{orders.map((order) => <article key={order.id} className="orders-history-card"><div className="orders-history-meta"><span>{order.id}</span><span>{formatOrderDate(order.createdAt)}</span></div><div className="orders-history-main"><div className="orders-history-products">{order.items.slice(0, 3).map((item, index) => <SmartImage key={`${item.id}-${index}`} src={item.image} alt={item.name} title={item.name} />)}<div><strong>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</strong><small>{order.orderType === "dine-in" ? "Dine-in" : "Home delivery"}</small></div></div><div className="orders-history-status"><span className={`order-status-pill status-${String(order.status || "Received").toLowerCase()}`}>{order.status || "Received"}</span><strong>{formatPrice(order.total)}</strong></div></div><Link to={`/orders/${order.id}`} className="orders-history-link">View receipt & status <span>↗</span></Link></article>)}</div> : <div className="catalog-empty"><span>✦</span><h3>Your first sweet order is waiting.</h3><p>Your orders will appear here after you place them.</p><Link to="/categories" className="button button-gold">Browse the menu ↗</Link></div>}
  </div></main>;
}
