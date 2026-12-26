import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BrowserRouter,
  Link,
  Outlet,
  Route,
  Routes,
  useLocation,
  useOutletContext,
  useParams,
} from "react-router-dom";
import SmoothScroll from "./components/SmoothScroll.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import QuickViewModal from "./components/QuickViewModal.jsx";
import { canTransitionOrderStatus } from "./data/orderRules.js";
import { repriceCartItems } from "./data/cartPricing.js";
import { buildCategories, categories as defaultCategories, getDefaultVariant, products as defaultProducts } from "./data/products.js";
import { migrateCartItems, migrateCategoryEntries, migrateProductCatalog } from "./data/migrations.js";
import { api } from "./services/api.js";
import "./index.css";

const HomePage = lazy(() => import("./pages/HomePage.jsx"));
const CatalogPage = lazy(() => import("./pages/CatalogPage.jsx"));
const ProductPage = lazy(() => import("./pages/ProductPage.jsx"));
const CartPage = lazy(() => import("./pages/CartPage.jsx"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage.jsx"));
const OrderPage = lazy(() => import("./pages/OrderPage.jsx"));
const OrdersPage = lazy(() => import("./pages/OrdersPage.jsx"));
const WishlistPage = lazy(() => import("./pages/WishlistPage.jsx"));
const AccountPage = lazy(() => import("./pages/AccountPage.jsx"));
const DevelopmentAdminRoute = lazy(() => import("./pages/DevelopmentAdminRoute.jsx"));

function readStored(key, fallback, isValid = () => true) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Paras store information could not be saved for ${key}.`, error);
  }
}

function loadCatalogProducts() {
  const valid = (value) => Array.isArray(value) && value.every((item) => item && Number.isInteger(Number(item.id)) && item.name && item.category);
  const current = readStored("paras-products-v4", null, valid);
  if (current) return migrateProductCatalog(defaultProducts, current);
  const legacy = readStored("paras-products-v3", null, valid) || readStored("paras-products-v2", null, valid);
  return migrateProductCatalog(defaultProducts, legacy);
}

function loadCategoryEntries() {
  const fallback = defaultCategories.map(({ name, label, icon, image }) => ({ name, label, icon, image }));
  const current = readStored("paras-categories-v3", null, Array.isArray);
  if (current) return migrateCategoryEntries(fallback, current);
  const legacy = readStored("paras-categories-v2", null, Array.isArray);
  return migrateCategoryEntries(fallback, legacy);
}

function loadCartItems(products) {
  const current = readStored("paras-cart-v4", null, Array.isArray);
  if (current) return current;
  const legacy = readStored("paras-cart-v3", [], Array.isArray);
  return migrateCartItems(legacy, products);
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const timer = window.setTimeout(() => {
        document.querySelector(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function StoreLayout({ store }) {
  const location = useLocation();
  const isCheckout = location.pathname === "/checkout";
  const isAdmin = location.pathname.startsWith("/admin");

  return (
    <>
      {!isAdmin && <Navbar cartCount={store.cartCount} cartSubtotal={store.cartSubtotal} favoritesCount={store.favorites.length} />}
      {store.storeError && (
        <div className="store-service-alert" role="alert">
          <span>{store.storeError}</span>
          <button type="button" onClick={store.retryStore}>Retry</button>
        </div>
      )}
      <div id="main-content" tabIndex={-1}>
        <Suspense fallback={<main className="page-loading" role="status" aria-live="polite"><span className="page-loading-mark">P</span><span>Preparing something lovely…</span></main>}>
          <Outlet context={store} />
        </Suspense>
      </div>
      {!isCheckout && !isAdmin && <Footer />}
      {store.toast && (
        <div className="toast-message" role="status" aria-live="polite">
          <span aria-hidden="true">✦</span>
          <span>{store.toast}</span>
          <button type="button" onClick={store.dismissToast} aria-label="Dismiss notification">×</button>
        </div>
      )}
      <QuickViewModal
        key={store.quickViewProduct?.id ?? "quickview-closed"}
        product={store.quickViewProduct}
        availability={store.availability}
        inventory={store.inventory}
        onClose={store.closeQuickView}
        onAdd={store.addToCart}
      />
    </>
  );
}

function useStore() {
  const [catalogProducts, setCatalogProducts] = useState(loadCatalogProducts);
  const [categoryEntries, setCategoryEntries] = useState(loadCategoryEntries);
  const categories = useMemo(() => buildCategories(catalogProducts, categoryEntries), [catalogProducts, categoryEntries]);
  const [cart, setCart] = useState(() => loadCartItems(catalogProducts));
  const pricedCart = useMemo(() => repriceCartItems(cart, catalogProducts), [cart, catalogProducts]);
  const [favorites, setFavorites] = useState(() => readStored("paras-favorites-v3", [], Array.isArray));
  const [orders, setOrders] = useState([]);
  const [manualAvailability, setManualAvailability] = useState({});
  const [inventory, setInventory] = useState(() => Object.fromEntries(catalogProducts.map((product) => [product.id, 0])));
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [storeError, setStoreError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [toast, setToast] = useState("");
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const toastTimer = useRef(null);

  // Persist the derived cart so catalogue price or variant edits are reflected
  // without synchronously updating React state from an effect.
  useEffect(() => writeStored("paras-cart-v4", pricedCart), [pricedCart]);
  useEffect(() => writeStored("paras-favorites-v3", favorites), [favorites]);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  useEffect(() => {
    const syncKeys = {
      "paras-cart-v4": (value) => Array.isArray(value) && setCart(value),
      "paras-favorites-v3": (value) => Array.isArray(value) && setFavorites(value),
    };
    const handleStorage = (event) => {
      if (!event.key || !Object.hasOwn(syncKeys, event.key)) return;
      try {
        const value = event.newValue === null ? null : JSON.parse(event.newValue);
        if (value !== null) syncKeys[event.key](value);
      } catch (error) {
        console.warn("A store update from another tab could not be read.", error);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const refreshCatalog = useCallback(async () => {
    const [catalogue, menu] = await Promise.all([api.catalog.products(), api.catalog.categories()]);
    setCatalogProducts(catalogue.products);
    setCategoryEntries(menu.categories);
    setInventory(Object.fromEntries(catalogue.products.map((product) => [product.id, product.stockQuantity])));
    setManualAvailability(Object.fromEntries(catalogue.products.map((product) => [product.id, product.isActive])));
    setCatalogLoaded(true);
    setStoreError("");
    return { products: catalogue.products, categories: menu.categories };
  }, []);

  const refreshOrders = useCallback(async () => {
    const result = await api.orders.mine();
    setOrders(result.orders);
    return result.orders;
  }, []);

  const retryStore = useCallback(() => {
    Promise.all([refreshCatalog(), refreshOrders()]).catch((error) => setStoreError(error.message));
  }, [refreshCatalog, refreshOrders]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => Promise.all([refreshCatalog(), refreshOrders()]))
      .catch((error) => { if (active) setStoreError(error.message); });
    return () => { active = false; };
  }, [refreshCatalog, refreshOrders]);

  const availability = useMemo(() => Object.fromEntries(catalogProducts.map((product) => [
    product.id,
    catalogLoaded && manualAvailability[product.id] !== false && Number(inventory[product.id] ?? 0) > 0,
  ])), [catalogProducts, catalogLoaded, manualAvailability, inventory]);
  const cartSubtotal = useMemo(
    () => pricedCart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
    [pricedCart]
  );
  const cartCount = useMemo(
    () => pricedCart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [pricedCart]
  );
  const delivery = cartSubtotal === 0 || cartSubtotal >= 999 ? 0 : 50;
  const total = cartSubtotal + delivery;
  const totalStock = useMemo(() => Object.values(inventory).reduce((sum, quantity) => sum + Number(quantity || 0), 0), [inventory]);
  const lowStockCount = useMemo(() => catalogProducts.filter((product) => Number(inventory[product.id] ?? 0) > 0 && Number(inventory[product.id] ?? 0) <= 3).length, [catalogProducts, inventory]);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  }, []);

  const addToCart = useCallback((product, quantity = 1, variant = null) => {
    if (!product?.id || !availability[product.id]) {
      notify(`${product?.name || "This item"} is currently out of stock`);
      return false;
    }
    const requestedQuantity = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
    const alreadyInCart = pricedCart.reduce((sum, item) => item.id === product.id ? sum + Number(item.quantity || 0) : sum, 0);
    const stockRemaining = Math.max(0, Number(inventory[product.id] ?? 0) - alreadyInCart);
    if (stockRemaining < 1) {
      notify(`All available ${product.name} units are already in your bag`);
      return false;
    }
    const acceptedQuantity = Math.min(requestedQuantity, stockRemaining);
    const selected = product.sizes?.find((item) => item.label === variant?.label) || getDefaultVariant(product);
    const itemKey = `${product.id}:${selected.label}`;

    setCart((current) => {
      const normalized = repriceCartItems(current, catalogProducts);
      const existing = normalized.find((item) => item.itemKey === itemKey);
      if (existing) {
        return normalized.map((item) => item.itemKey === itemKey
          ? { ...item, quantity: item.quantity + acceptedQuantity }
          : item);
      }
      return [...normalized, {
        ...product,
        price: selected.price,
        variant: selected.label,
        itemKey,
        quantity: acceptedQuantity,
      }];
    });
    notify(acceptedQuantity < requestedQuantity
      ? `Added ${acceptedQuantity}. Only ${stockRemaining} unit(s) were available.`
      : `${product.name} added to your bag`);
    return true;
  }, [availability, pricedCart, inventory, catalogProducts, notify]);

  const updateQuantity = useCallback((itemKey, quantity) => {
    const requested = Math.floor(Number(quantity));
    const target = pricedCart.find((item) => item.itemKey === itemKey);
    if (!target) return;
    if (!Number.isFinite(requested) || requested < 1) {
      setCart((current) => repriceCartItems(current, catalogProducts).filter((item) => item.itemKey !== itemKey));
      return;
    }
    const otherProductQuantity = pricedCart.reduce((sum, item) => item.id === target.id && item.itemKey !== itemKey ? sum + Number(item.quantity || 0) : sum, 0);
    const maxForThisLine = Math.max(0, Number(inventory[target.id] ?? 0) - otherProductQuantity);
    if (requested > maxForThisLine) {
      if (maxForThisLine === 0) {
        setCart((current) => repriceCartItems(current, catalogProducts).filter((item) => item.itemKey !== itemKey));
      } else {
        setCart((current) => repriceCartItems(current, catalogProducts).map((item) => item.itemKey === itemKey ? { ...item, quantity: maxForThisLine } : item));
      }
      notify(maxForThisLine === 0 ? `${target.name} is no longer available in the requested quantity` : `Stock limit reached. Updated to ${maxForThisLine}.`);
      return;
    }
    setCart((current) => repriceCartItems(current, catalogProducts).map((item) => item.itemKey === itemKey ? { ...item, quantity: Math.min(99, requested) } : item));
  }, [pricedCart, inventory, catalogProducts, notify]);

  const removeFromCart = useCallback((itemKey) => {
    setCart((current) => repriceCartItems(current, catalogProducts).filter((item) => item.itemKey !== itemKey));
    notify("Item removed from your bag");
  }, [catalogProducts, notify]);

  const toggleFavorite = useCallback((id) => {
    setFavorites((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
  }, []);

  const placeOrder = useCallback(async (details, idempotencyKey) => {
    if (!catalogLoaded) throw new Error("The store catalogue is still loading. Please try again.");
    if (!pricedCart.length) throw new Error("Your bag is empty.");
    const payload = {
      customer: details.customer,
      orderType: details.orderType,
      payment: details.orderType === "dine-in" ? "at_cafe" : details.payment,
      items: pricedCart.map((item) => ({
        productId: item.id,
        variant: item.variant || item.weight,
        quantity: item.quantity,
      })),
      ...(details.orderType === "delivery" ? { deliveryAddress: details.deliveryAddress } : { dineIn: details.dineIn }),
    };
    const response = await api.orders.create(payload, idempotencyKey);
    const order = response.order;
    setOrders((current) => [order, ...current.filter((item) => item.id !== order.id)]);
    setSelectedOrder(order);
    setCart([]);
    notify("Your order has been placed successfully.");
    Promise.all([refreshCatalog(), refreshOrders()]).catch((error) => setStoreError(error.message));
    return order;
  }, [catalogLoaded, pricedCart, notify, refreshCatalog, refreshOrders]);

  const updateOrderStatus = useCallback(async (id, status) => {
    const existing = orders.find((order) => order.id === id);
    if (!existing || !canTransitionOrderStatus(existing.status, status)) {
      notify("That order status change is not allowed.");
      return false;
    }
    try {
      const response = await api.orders.setStatus(id, status.toUpperCase());
      setOrders((current) => current.map((order) => order.id === id ? response.order : order));
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  }, [orders, notify]);

  const loadOrder = useCallback(async (id) => {
    try {
      const response = await api.orders.get(id);
      setSelectedOrder(response.order);
      return response.order;
    } catch (error) {
      setSelectedOrder(null);
      throw error;
    }
  }, []);

  const cancelOrder = useCallback(async (id) => {
    try {
      const response = await api.orders.cancel(id);
      setOrders((current) => current.map((order) => order.id === id ? response.order : order));
      setSelectedOrder(response.order);
      refreshCatalog().catch((error) => setStoreError(error.message));
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  }, [refreshCatalog, notify]);

  const openQuickView = useCallback((product) => setQuickViewProduct(product), []);
  const closeQuickView = useCallback(() => setQuickViewProduct(null), []);
  const dismissToast = useCallback(() => {
    window.clearTimeout(toastTimer.current);
    setToast("");
  }, []);

  return {
    products: catalogProducts, categories, cart: pricedCart, favorites, orders, availability, manualAvailability, inventory, totalStock, lowStockCount, toast, quickViewProduct,
    storeError, catalogLoaded, selectedOrder,
    cartSubtotal, cartCount, delivery, total,
    addToCart, updateQuantity, removeFromCart, toggleFavorite,
    placeOrder, updateOrderStatus, loadOrder, cancelOrder, refreshCatalog, refreshOrders, retryStore, notify,
    openQuickView, closeQuickView, dismissToast,
  };
}

function HomeRoute() {
  const store = useOutletContext();
  return <HomePage {...store} />;
}
function CatalogRoute() {
  const store = useOutletContext();
  return <CatalogPage {...store} />;
}
function ProductRoute() {
  const store = useOutletContext();
  const publicCategoryNames = new Set(store.categories.filter((category) => category.published).map((category) => category.name));
  const publicProducts = store.products.filter((product) => publicCategoryNames.has(product.category));
  return <ProductPage {...store} products={publicProducts} />;
}
function CartRoute() {
  const store = useOutletContext();
  return <CartPage
    cart={store.cart}
    availability={store.availability}
    inventory={store.inventory}
    subtotal={store.cartSubtotal}
    delivery={store.delivery}
    total={store.total}
    onQuantity={store.updateQuantity}
    onRemove={store.removeFromCart}
    onQuickView={store.openQuickView}
  />;
}
function CheckoutRoute() {
  const store = useOutletContext();
  return <CheckoutPage
    cart={store.cart}
    availability={store.availability}
    inventory={store.inventory}
    subtotal={store.cartSubtotal}
    delivery={store.delivery}
    total={store.total}
    catalogLoaded={store.catalogLoaded}
    onPlaceOrder={store.placeOrder}
  />;
}
function OrderRoute() {
  const store = useOutletContext();
  const { id } = useParams();
  const [orderLookup, setOrderLookup] = useState(null);
  const { loadOrder } = store;
  const order = store.orders.find((item) => item.id === id)
    || (store.selectedOrder?.id === id ? store.selectedOrder : null)
    || (orderLookup?.id === id ? orderLookup.order : null);
  const lookupError = orderLookup?.id === id ? orderLookup.error : "";
  const loading = !order && !lookupError;
  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => loadOrder(id))
      .then((loaded) => { if (active) setOrderLookup({ id, order: loaded, error: "" }); })
      .catch((loadError) => { if (active) setOrderLookup({ id, order: null, error: loadError.message }); });
    return () => { active = false; };
  }, [id, loadOrder]);
  return <OrderPage order={order} loading={loading} error={lookupError} onCancel={store.cancelOrder} />;
}
function OrdersRoute() {
  const store = useOutletContext();
  return <OrdersPage orders={store.orders} />;
}
function WishlistRoute() {
  const store = useOutletContext();
  const publicCategoryNames = new Set(store.categories.filter((category) => category.published).map((category) => category.name));
  const publicProducts = store.products.filter((product) => publicCategoryNames.has(product.category));
  return <WishlistPage products={publicProducts} favorites={store.favorites} toggleFavorite={store.toggleFavorite} addToCart={store.addToCart} openQuickView={store.openQuickView} availability={store.availability} inventory={store.inventory} />;
}
function AdminRoute() {
  return (
    <Suspense fallback={<main className="admin-access-page"><p>Opening store management…</p></main>}>
      <DevelopmentAdminRoute />
    </Suspense>
  );
}

function NotFound() {
  return (
    <main className="not-found page-width">
      <span aria-hidden="true">✦</span>
      <h1>Looks like this page<br /><em>took a sweet detour.</em></h1>
      <p>Let's get you back to the good stuff.</p>
      <Link to="/" className="button button-gold">Back home <span>↗</span></Link>
    </main>
  );
}

function AppRoutes() {
  const store = useStore();

  return (
    <BrowserRouter>
      <SmoothScroll>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<StoreLayout store={store} />}>
            <Route index element={<HomeRoute />} />
            <Route path="categories" element={<CatalogRoute />} />
            <Route path="products/:id" element={<ProductRoute />} />
            <Route path="cart" element={<CartRoute />} />
            <Route path="checkout" element={<CheckoutRoute />} />
            <Route path="orders" element={<OrdersRoute />} />
            <Route path="wishlist" element={<WishlistRoute />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="orders/:id" element={<OrderRoute />} />
            <Route path="admin" element={<AdminRoute />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </SmoothScroll>
    </BrowserRouter>
  );
}

export default function App() {
  return <AppRoutes />;
}
