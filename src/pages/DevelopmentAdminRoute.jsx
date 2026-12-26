import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api } from "../services/api.js";
import { ORDER_STATUS_TRANSITIONS } from "../data/orderRules.js";
import AdminPage from "./AdminPage.jsx";
import AdminLoginPage from "./AdminLoginPage.jsx";

export default function DevelopmentAdminRoute() {
  const store = useOutletContext();
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState({});
  const [error, setError] = useState("");

  const refreshData = useCallback(async () => {
    const [catalogue, menu, orderList, stock] = await Promise.all([
      api.admin.products(),
      api.admin.categories(),
      api.orders.all(),
      api.admin.inventory(),
    ]);
    setProducts(catalogue.products);
    setCategories(menu.categories);
    setOrders(orderList.orders);
    setInventory(Object.fromEntries(stock.inventory.map((item) => [item.productId, item.quantity])));
  }, []);

  useEffect(() => {
    let active = true;
    api.auth.me()
      .then(({ user: current }) => {
        if (active && current?.role === "admin") setUser(current);
      })
      .catch((loadError) => {
        if (loadError.status !== 401) setError(loadError.message);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    Promise.resolve().then(() => refreshData()).catch((loadError) => setError(loadError.message));
  }, [user, refreshData]);

  const handleLogin = async (adminId, password) => {
    const result = await api.auth.login({ identifier: adminId, password });
    if (result.user?.role !== "admin") {
      await api.auth.logout();
      throw new Error("This account does not have administrator access.");
    }
    setError("");
    setUser(result.user);
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
      setUser(null);
    } catch (logoutError) {
      store.notify(logoutError.message);
    }
  };

  const updateOrderStatus = async (id, status) => {
    try {
      const nextStatus = Object.keys(ORDER_STATUS_TRANSITIONS).find((key) =>
        ORDER_STATUS_TRANSITIONS[key].includes(status)
      );
      const result = await api.orders.setStatus(id, nextStatus || status.toUpperCase());
      setOrders((current) => current.map((order) => order.id === id ? result.order : order));
      return true;
    } catch (updateError) {
      store.notify(updateError.message);
      return false;
    }
  };

  const setProductActive = async (id, active) => {
    try {
      const result = active ? await api.admin.restoreProduct(id) : await api.admin.archiveProduct(id);
      setProducts((current) => current.map((item) => item.id === id ? result.product : item));
      await Promise.all([refreshData(), store.refreshCatalog()]);
      return true;
    } catch (updateError) {
      store.notify(updateError.message);
      return false;
    }
  };

  const changeStock = async (id, quantity) => {
    try {
      const result = await api.admin.setStock(id, { quantity: Number(quantity), note: "Verified administrator inventory count." });
      setProducts((current) => current.map((item) => item.id === id ? result.product : item));
      setInventory((current) => ({ ...current, [id]: result.product.stockQuantity }));
      await store.refreshCatalog();
      return true;
    } catch (stockError) {
      store.notify(stockError.message);
      return false;
    }
  };

  const saveProduct = async (draft, id) => {
    try {
      const categoryId = categories.find((item) => item.name === draft.category)?.id;
      if (!categoryId) throw new Error("Choose a valid category.");
      const payload = {
        name: draft.name,
        categoryId,
        badge: draft.badge,
        description: draft.description,
        image: draft.image,
        images: [draft.image],
        ingredients: draft.ingredients,
        allergens: draft.allergens,
        variants: [{ label: draft.weight, price: Number(draft.price), isDefault: true }],
        stock: Number(draft.stock),
      };
      const result = id === undefined
        ? await api.admin.createProduct(payload)
        : await api.admin.updateProduct(id, payload);
      await refreshData();
      await store.refreshCatalog();
      return Boolean(result.product);
    } catch (saveError) {
      store.notify(saveError.message);
      return false;
    }
  };

  const saveCategory = async (name, label, image, id) => {
    try {
      const result = id
        ? await api.admin.updateCategory(id, { name, label, ...(image ? { image } : {}) })
        : await api.admin.createCategory({ name, label, image: image || "/dessert-placeholder.svg", sortOrder: categories.length + 1 });
      setCategories((current) => id
        ? current.map((item) => item.id === id ? result.category : item)
        : [...current, result.category]);
      await store.refreshCatalog();
      return true;
    } catch (saveError) {
      store.notify(saveError.message);
      return false;
    }
  };

  const removeCategory = async (id) => {
    try {
      await api.admin.archiveCategory(id);
      await refreshData();
      await store.refreshCatalog();
      return true;
    } catch (removeError) {
      store.notify(removeError.message);
      return false;
    }
  };

  const uploadImage = async (file) => {
    const { image } = await api.admin.uploadImage(file);
    return image.url;
  };

  if (initializing) return <main className="admin-access-page"><p>Checking administrator session…</p></main>;
  if (!user) return <AdminLoginPage onAuthenticated={handleLogin} />;
  if (error && !products.length) {
    return <main className="admin-access-page"><p role="alert">{error}</p><button type="button" onClick={() => refreshData().catch((loadError) => setError(loadError.message))}>Retry</button></main>;
  }

  return (
    <AdminPage
      products={products}
      categories={categories}
      orders={orders}
      manualAvailability={Object.fromEntries(products.map((item) => [item.id, item.isActive]))}
      inventory={inventory}
      totalStock={Object.values(inventory).reduce((sum, quantity) => sum + Number(quantity || 0), 0)}
      lowStockCount={products.filter((item) => Number(inventory[item.id] || 0) > 0 && Number(inventory[item.id] || 0) <= 3).length}
      onStockChange={changeStock}
      onToggleAvailability={(id) => setProductActive(id, products.find((item) => item.id === id)?.isActive === false)}
      onUpdateOrderStatus={updateOrderStatus}
      onAddProduct={(draft) => saveProduct(draft)}
      onUpdateProduct={(id, draft) => saveProduct(draft, id)}
      onDeleteProduct={(id) => setProductActive(id, false)}
      onAddCategory={({ name, label, image }) => saveCategory(name, label, image)}
      onRenameCategory={(oldName, newName, label, image) => saveCategory(newName, label, image, categories.find((item) => item.name === oldName)?.id)}
      onDeleteCategory={(name) => removeCategory(categories.find((item) => item.name === name)?.id)}
      onUploadImage={uploadImage}
      onLogout={handleLogout}
    />
  );
}
