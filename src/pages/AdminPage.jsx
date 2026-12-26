import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../data/products.js";
import SmartImage from "../components/SmartImage.jsx";
import { storeProfile } from "../data/store.js";
import { ORDER_STATUS_TRANSITIONS } from "../data/orderRules.js";

const statusTransitions = ORDER_STATUS_TRANSITIONS;
const dateLabel = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};
const emptyProduct = () => ({ name: "", category: "Cakes", price: "", weight: "1 kg", badge: "FRESHLY MADE", description: "", image: "", stock: "0", ingredients: "", allergens: "" });

export default function AdminPage({
  products = [], categories = [], orders = [], manualAvailability = {}, inventory = {}, totalStock = 0, lowStockCount = 0,
  onStockChange = () => {}, onToggleAvailability = () => {}, onUpdateOrderStatus = () => {},
  onAddProduct = () => {}, onUpdateProduct = () => {}, onDeleteProduct = () => {},
  onAddCategory = () => {}, onRenameCategory = () => {}, onDeleteCategory = () => {}, onLogout = () => {},
  onUploadImage,
}) {
  const [tab, setTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [orderFilter, setOrderFilter] = useState("All");
  const [productEditor, setProductEditor] = useState(null);
  const [productDraft, setProductDraft] = useState(emptyProduct);
  const [categoryName, setCategoryName] = useState("");
  const [categoryLabel, setCategoryLabel] = useState("");
  const [categoryImage, setCategoryImage] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryDraft, setCategoryDraft] = useState({ name: "", label: "", image: "" });
  const productEditorRef = useRef(null);
  const [message, setMessage] = useState("");
  const [savingImage, setSavingImage] = useState(false);
  const [stockDrafts, setStockDrafts] = useState({});
  const [notificationPermission, setNotificationPermission] = useState(() => typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported");
  const seenOrderIds = useRef(new Set(orders.map((order) => order.id)));
  const newOrdersCount = orders.filter((order) => order.status === "Received").length;

  useEffect(() => {
    const seen = seenOrderIds.current;
    const newOrders = orders.filter((order) => order.id && !seen.has(order.id));
    seenOrderIds.current = new Set(orders.map((order) => order.id));
    if (notificationPermission !== "granted" || !newOrders.length || !("Notification" in window)) return;
    newOrders.filter((order) => order.status === "Received").forEach((order) => {
      const itemSummary = (order.items || []).slice(0, 3).map((item) => `${item.quantity} × ${item.name}`).join(", ");
      const notification = new Notification("New Paras Confectionary order", {
        body: `${order.id} · ${itemSummary || "New order"} · ${formatPrice(order.total)}`,
        tag: order.id,
        icon: "/paras-logo.webp",
      });
      notification.onclick = () => { window.focus(); setTab("orders"); notification.close(); };
    });
  }, [orders, notificationPermission]);

  const enableDeviceNotifications = async () => {
    if (!("Notification" in window)) {
      setNotificationPermission("unsupported");
      setMessage("This browser does not support desktop notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    setMessage(permission === "granted" ? "Order alerts enabled on this device." : "Browser notifications were not enabled.");
  };

  const visibleProducts = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return products.filter((product) =>
      (category === "All" || product.category === category) &&
      (!search || `${product.name} ${product.category}`.toLocaleLowerCase().includes(search))
    );
  }, [products, category, query]);
  const visibleOrders = useMemo(() => orders.filter((order) => orderFilter === "All" || order.status === orderFilter), [orders, orderFilter]);
  const completedValue = orders.filter((order) => order.status === "Completed").reduce((sum, order) => sum + Number(order.total || 0), 0);
  const openOrderValue = orders.filter((order) => !["Cancelled", "Completed"].includes(order.status)).reduce((sum, order) => sum + Number(order.total || 0), 0);
  const activeOrders = orders.filter((order) => !["Cancelled", "Completed"].includes(order.status)).length;

  useEffect(() => {
    if (!productEditor) return undefined;
    const previousFocus = document.activeElement;
    const dialog = productEditorRef.current;
    const focusable = () => dialog?.querySelectorAll('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
    window.requestAnimationFrame(() => focusable()?.[0]?.focus());
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setProductEditor(null);
      }
      if (event.key !== "Tab") return;
      const elements = focusable();
      if (!elements?.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [productEditor]);

  const setActiveTab = (nextTab) => { setTab(nextTab); setQuery(""); setMessage(""); };
  const updateDraft = (key, value) => setProductDraft((current) => ({ ...current, [key]: value }));
  const persistStock = async (id, quantity) => {
    const saved = await onStockChange(id, Number(quantity));
    if (saved) setStockDrafts((current) => { const next = { ...current }; delete next[id]; return next; });
  };
  const submitCategory = async (event) => {
    event.preventDefault();
    if (await onAddCategory({ name: categoryName, label: categoryLabel, image: categoryImage })) {
      setCategoryName("");
      setCategoryLabel("");
      setCategoryImage("");
    }
  };

  const openNewProduct = () => {
    setProductEditor({ mode: "create", id: null });
    setProductDraft({ ...emptyProduct(), category: categories[0]?.name || "Cakes" });
    setMessage("");
  };
  const openEditProduct = (product) => {
    setProductEditor({ mode: "edit", id: product.id });
    setProductDraft({
      name: product.name, category: product.category, price: String(product.price), weight: product.weight || "Regular",
      badge: product.badge || "FRESHLY MADE", description: product.description || "", image: product.image || "",
      stock: String(inventory[product.id] ?? 0), ingredients: product.ingredients || "", allergens: product.allergens || "",
    });
    setMessage("");
  };
  const saveProduct = async (event) => {
    event.preventDefault();
    const payload = { ...productDraft, price: Number(productDraft.price), stock: Number(productDraft.stock) };
    const saved = await (productEditor.mode === "create" ? onAddProduct(payload) : onUpdateProduct(productEditor.id, payload));
    if (saved) {
      if (productEditor.mode === "edit") onStockChange(productEditor.id, payload.stock);
      setProductEditor(null);
      setMessage(productEditor.mode === "create" ? "Product added to the catalogue." : "Product changes saved.");
    }
  };
  const onImageFile = async (file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setMessage("Choose a JPEG, PNG, or WebP image."); return; }
    if (file.size > 5 * 1024 * 1024) { setMessage("Image must be 5 MB or smaller."); return; }
    if (!onUploadImage) { setMessage("Image uploads are not configured."); return; }
    setSavingImage(true);
    try {
      const image = await onUploadImage(file);
      updateDraft("image", image);
      setMessage("Image uploaded to the store's configured image service.");
    } catch (error) {
      setMessage(error.message || "The image could not be uploaded.");
    } finally {
      setSavingImage(false);
    }
  };

  const navigation = [
    { id: "overview", icon: "⌂", label: "Overview" },
    { id: "orders", icon: "▤", label: "Orders" },
    { id: "products", icon: "◇", label: "Products" },
    { id: "categories", icon: "▦", label: "Categories" },
  ];

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <Link to="/" className="admin-brand"><span className="admin-brand-mark">P</span><span><strong>PARAS</strong><small>STORE MANAGEMENT</small></span></Link>
        <span className="admin-nav-label">WORKSPACE</span>
        {navigation.map((item) => (
          <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => setActiveTab(item.id)} aria-current={tab === item.id ? "page" : undefined}>
            <span aria-hidden="true">{item.icon}</span>{item.label}
            {item.id === "orders" && activeOrders > 0 && <b>{activeOrders > 99 ? "99+" : activeOrders}</b>}
          </button>
        ))}
        <div className="admin-sidebar-bottom"><span>STORE INFORMATION</span><p>{storeProfile.address}</p><p>Owner: {storeProfile.owner}</p><Link to="/">← Return to storefront</Link></div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div><span className="eyebrow"><i /> PARAS CONFECTIONARY</span><h1>{tab === "overview" ? "Overview" : tab === "orders" ? "Order management" : tab === "products" ? "Product catalogue" : "Category management"}</h1></div>
          <div className="admin-topbar-actions">
            <button type="button" className="admin-notification-button" onClick={enableDeviceNotifications} disabled={notificationPermission === "granted" || notificationPermission === "unsupported"}>
              <span aria-hidden="true">♢</span>
              {notificationPermission === "granted" ? "Alerts enabled" : notificationPermission === "denied" ? "Alerts blocked" : "Enable order alerts"}
              {newOrdersCount > 0 && <b>{newOrdersCount}</b>}
            </button>
            <span className="admin-store-owner">Owner · {storeProfile.owner}</span>
            <button type="button" className="admin-signout-button" onClick={onLogout}>Sign out ↗</button>
          </div>
        </header>

        {message && <p className="admin-feedback" role="status">{message}</p>}

        {tab === "overview" && (
          <>
            <div className="admin-stat-grid">
              <article><span>CATALOGUE ITEMS</span><strong>{products.length}</strong><small>Across {categories.length} collections</small></article>
              <article><span>ACTIVE ORDERS</span><strong>{activeOrders}</strong><small>Awaiting completion</small></article>
              <article><span>COMPLETED ORDER VALUE</span><strong>{formatPrice(completedValue)}</strong><small>Value of completed orders</small></article>
              <article><span>OPEN ORDER VALUE</span><strong>{formatPrice(openOrderValue)}</strong><small>Not yet completed</small></article>
              <article><span>UNITS IN STOCK</span><strong>{totalStock}</strong><small>{lowStockCount} products at low stock</small></article>
            </div>
            <div className="admin-inventory-note"><strong>Inventory control</strong><span>Stock is reserved when an order is placed and returned if that order is cancelled.</span></div>
            <div className="admin-inventory-note"><strong>Shared store data</strong><span>Products, inventory, reservations and orders are stored in the connected store database and shared across authorized devices.</span></div>
            <div className="admin-notification-note">
              <div><strong>Order alerts on this device</strong><span>{notificationPermission === "granted" ? "Browser alerts are enabled while this store dashboard is open." : notificationPermission === "denied" ? "Notifications are blocked in browser settings." : "Enable browser alerts to be notified about orders arriving in this browser."}</span></div>
              <button type="button" onClick={enableDeviceNotifications} disabled={notificationPermission === "granted" || notificationPermission === "unsupported"}>{notificationPermission === "granted" ? "Enabled" : "Enable alerts"}</button>
              <small>Customers can send full order details to the store on WhatsApp from their order confirmation. Automatic alerts across devices will be connected through the secure backend.</small>
            </div>
            <div className="admin-content-card">
              <div className="admin-card-heading"><div><span className="eyebrow"><i /> LATEST ACTIVITY</span><h2>Recent orders</h2></div><button type="button" className="admin-link-button" onClick={() => setActiveTab("orders")}>View all ↗</button></div>
              {orders.length ? <div className="admin-order-list">{orders.slice(0, 5).map((order) => <div className="admin-order-row" key={order.id}><div><strong>{order.id}</strong><small>{order.customer?.name || "Customer"} · {dateLabel(order.createdAt)}</small></div><span className={`order-status-pill status-${String(order.status || "received").toLowerCase()}`}>{order.status || "Received"}</span><b>{formatPrice(order.total)}</b></div>)}</div> : <div className="admin-empty-state"><span>✦</span><strong>No orders yet</strong><p>New customer orders will appear here.</p><Link to="/categories">Browse storefront ↗</Link></div>}
            </div>
            <div className="admin-content-card">
              <div className="admin-card-heading"><div><span className="eyebrow"><i /> COLLECTIONS</span><h2>Category health</h2></div><button type="button" className="admin-link-button" onClick={() => setActiveTab("categories")}>Manage categories ↗</button></div>
              <div className="admin-category-grid">{categories.map((item) => <div key={item.name}><span>{item.name}</span><strong>{item.count}</strong><small>products</small></div>)}</div>
            </div>
          </>
        )}

        {tab === "orders" && (
          <div className="admin-content-card">
            <div className="admin-card-heading"><div><span className="eyebrow"><i /> CUSTOMER ACTIVITY</span><h2>Orders ({visibleOrders.length})</h2></div><label className="admin-filter-label">Filter status<select value={orderFilter} onChange={(event) => setOrderFilter(event.target.value)}>{["All", "Received", "Confirmed", "Preparing", "Ready", "Completed", "Cancelled"].map((status) => <option key={status}>{status}</option>)}</select></label></div>
            {visibleOrders.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th scope="col">ORDER</th><th scope="col">CUSTOMER</th><th scope="col">TYPE</th><th scope="col">TOTAL</th><th scope="col">STATUS</th><th scope="col">DETAILS</th></tr></thead><tbody>{visibleOrders.map((order) => {
              const options = statusTransitions[order.status] || [];
              return <tr key={order.id}><td><strong>{order.id}</strong><small>{dateLabel(order.createdAt)}</small></td><td>{order.customer?.name || "—"}<small>{order.customer?.phone || "—"}</small></td><td>{order.orderType === "dine-in" ? `Dine-in · ${order.dineIn?.tableNumber || "Table pending"}` : "Delivery"}</td><td>{formatPrice(order.total)}</td><td><select value={order.status || "Received"} onChange={(event) => onUpdateOrderStatus(order.id, event.target.value)} aria-label={`Update status for ${order.id}`} disabled={!options.length}><option value={order.status}>{order.status}</option>{options.map((status) => <option key={status} value={status}>{status}</option>)}</select></td><td><Link to={`/orders/${order.id}`}>View ↗</Link></td></tr>;
            })}</tbody></table></div> : <div className="admin-empty-state"><span>✦</span><strong>{orders.length ? "No orders match this filter" : "No orders yet"}</strong><p>{orders.length ? "Choose a different status to see more orders." : "New orders placed through the storefront will appear here."}</p></div>}
          </div>
        )}

        {tab === "products" && (
          <div className="admin-content-card">
            <div className="admin-card-heading"><div><span className="eyebrow"><i /> CATALOGUE CONTROL</span><h2>Products ({visibleProducts.length} of {products.length})</h2></div><button type="button" className="button button-gold admin-add-button" onClick={openNewProduct}>+ Add product</button></div>
            <div className="admin-product-controls"><label className="sr-only" htmlFor="admin-product-search">Search products</label><input id="admin-product-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" /><label className="sr-only" htmlFor="admin-product-category">Filter by category</label><select id="admin-product-category" value={category} onChange={(event) => setCategory(event.target.value)}><option>All</option>{categories.map((item) => <option key={item.name}>{item.name}</option>)}</select></div>
            {visibleProducts.length ? <div className="admin-product-list">{visibleProducts.map((product) => {
              const stock = Math.max(0, Number(inventory[product.id] ?? 0));
              const listed = manualAvailability[product.id] !== false;
              return <div className="admin-product-row" key={product.id}>
                <SmartImage src={product.image} alt={product.name} loading="lazy" sizes="48px" />
                <div className="admin-product-identity"><strong>{product.name}</strong><small>{product.category} · {formatPrice(product.price)}</small></div>
                <div className="admin-stock-editor"><label htmlFor={`stock-${product.id}`}>Stock units</label><div className="admin-stock-stepper"><button type="button" onClick={() => persistStock(product.id, Math.max(0, stock - 1))} disabled={stock <= 0} aria-label={`Decrease stock for ${product.name}`}>−</button><input id={`stock-${product.id}`} type="number" inputMode="numeric" min="0" max="999" step="1" value={stockDrafts[product.id] ?? stock} onChange={(event) => setStockDrafts((current) => ({ ...current, [product.id]: event.target.value }))} onBlur={() => stockDrafts[product.id] !== undefined && persistStock(product.id, stockDrafts[product.id])} aria-label={`Stock quantity for ${product.name}`} /><button type="button" onClick={() => persistStock(product.id, Math.min(999, stock + 1))} disabled={stock >= 999} aria-label={`Increase stock for ${product.name}`}>+</button></div><small className={stock === 0 ? "stock-status-out" : stock <= 3 ? "stock-status-low" : "stock-status-ok"}>{stock === 0 ? "Out of stock" : stock <= 3 ? `Low stock · ${stock} left` : `${stock} units available`}</small></div>
                <label className="availability-toggle"><input type="checkbox" checked={listed} onChange={() => onToggleAvailability(product.id)} /><span>{listed ? "Listing active" : "Paused"}</span></label>
                <div className="admin-row-actions"><button type="button" onClick={() => openEditProduct(product)}>Edit</button><button type="button" className="danger" onClick={() => { if (window.confirm(`Remove ${product.name} from the catalogue?`)) onDeleteProduct(product.id); }}>Remove</button></div>
              </div>;
            })}</div> : <div className="admin-empty-state"><strong>No products found</strong><p>Try another product name or category.</p><button type="button" className="admin-link-button" onClick={() => { setQuery(""); setCategory("All"); }}>Clear filters</button></div>}
          </div>
        )}

        {tab === "categories" && (
          <div className="admin-content-card">
            <div className="admin-card-heading"><div><span className="eyebrow"><i /> MENU STRUCTURE</span><h2>Categories ({categories.length})</h2></div></div>
            <form className="admin-category-create" onSubmit={submitCategory}>
              <input aria-label="New category name" placeholder="Category name" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} required />
              <input aria-label="Category description" placeholder="Short description" value={categoryLabel} onChange={(event) => setCategoryLabel(event.target.value)} />
              <input aria-label="Category image URL" type="url" placeholder="Category image URL (optional)" value={categoryImage} onChange={(event) => setCategoryImage(event.target.value)} />
              <button className="button button-gold" type="submit">Add category</button>
            </form>
            <div className="admin-category-manage-grid">{categories.map((item) => <article key={item.id || item.name}><SmartImage src={item.image} alt={`${item.name} collection`} sizes="65px" /><div className="admin-category-identity"><strong>{item.name}</strong><small>{item.label}</small><b>{item.count} items</b><em className={item.published ? "category-published" : "category-draft"}>{item.published ? "Visible on storefront" : `Add ${Math.max(0, 5 - item.count)} products to publish`}</em></div><div className="admin-row-actions">{editingCategory === item.name ? <><button type="button" onClick={async () => { if (await onRenameCategory(item.name, categoryDraft.name, categoryDraft.label, categoryDraft.image)) setEditingCategory(null); }}>Save</button><button type="button" onClick={() => setEditingCategory(null)}>Cancel</button></> : <button type="button" onClick={() => { setEditingCategory(item.name); setCategoryDraft({ name: item.name, label: item.label, image: item.image || "" }); }}>Edit</button>}<button type="button" className="danger" onClick={() => { if (window.confirm(`Remove the ${item.name} category? It must contain no active products.`)) onDeleteCategory(item.name); }}>Remove</button></div>{editingCategory === item.name && <div className="admin-category-edit"><input aria-label="Category name" value={categoryDraft.name} onChange={(event) => setCategoryDraft((current) => ({ ...current, name: event.target.value }))}/><input aria-label="Category description" value={categoryDraft.label} onChange={(event) => setCategoryDraft((current) => ({ ...current, label: event.target.value }))}/><input aria-label="Category image URL" type="url" value={categoryDraft.image} onChange={(event) => setCategoryDraft((current) => ({ ...current, image: event.target.value }))}/></div>}</article>)}</div>
          </div>
        )}
      </section>

      {productEditor && (
        <div className="admin-editor-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setProductEditor(null); }}>
          <section ref={productEditorRef} className="admin-editor-modal" role="dialog" aria-modal="true" aria-labelledby="admin-product-editor-title" tabIndex={-1}>
            <div className="admin-card-heading"><div><span className="eyebrow"><i /> CATALOGUE</span><h2 id="admin-product-editor-title">{productEditor.mode === "create" ? "Add a product" : "Edit product"}</h2></div><button type="button" className="admin-editor-close" onClick={() => setProductEditor(null)} aria-label="Close product editor">×</button></div>
            <form className="admin-product-form" onSubmit={saveProduct}>
              <label>Product name<input value={productDraft.name} onChange={(event) => updateDraft("name", event.target.value)} required maxLength={80}/></label>
              <div className="admin-form-grid"><label>Category<select value={productDraft.category} onChange={(event) => updateDraft("category", event.target.value)}>{categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label><label>Price (₹)<input type="number" min="1" max="100000" value={productDraft.price} onChange={(event) => updateDraft("price", event.target.value)} required/></label></div>
              <div className="admin-form-grid"><label>Pack / size<input value={productDraft.weight} onChange={(event) => updateDraft("weight", event.target.value)} required/></label><label>Opening stock<input type="number" min="0" max="999" value={productDraft.stock} onChange={(event) => updateDraft("stock", event.target.value)} required/></label></div>
              <label>Short description<textarea rows="2" value={productDraft.description} onChange={(event) => updateDraft("description", event.target.value)} required maxLength={240}/></label>
              <label>Product image URL<input type="url" value={productDraft.image.startsWith("data:") ? "" : productDraft.image} onChange={(event) => updateDraft("image", event.target.value)} placeholder="https://…" /></label>
              <label className="admin-upload-label">Or choose a product image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onImageFile(event.target.files?.[0])} disabled={savingImage}/><small>Uploads are validated and stored by the configured image-hosting service. Direct HTTPS image URLs are also supported.</small></label>
              {productDraft.image && <div className="admin-upload-preview"><SmartImage src={productDraft.image} alt="Product image preview" sizes="100px" /></div>}
              <details className="admin-optional-details"><summary>Product information (optional)</summary><label>Ingredients<textarea rows="2" value={productDraft.ingredients} onChange={(event) => updateDraft("ingredients", event.target.value)}/></label><label>Allergen information<textarea rows="2" value={productDraft.allergens} onChange={(event) => updateDraft("allergens", event.target.value)}/></label><p className="admin-nutrition-note">A per-serving nutrition estimate is generated for the selected product category. Confirm the actual recipe and serving weight before treating these values as final product information.</p></details>
              <div className="admin-editor-actions"><button type="button" className="admin-secondary-button" onClick={() => setProductEditor(null)}>Cancel</button><button type="submit" className="button button-gold" disabled={savingImage || !productDraft.image.trim()}>{savingImage ? "Preparing image…" : productEditor.mode === "create" ? "Add product" : "Save changes"}</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
