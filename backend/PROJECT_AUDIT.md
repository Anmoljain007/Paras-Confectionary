# Existing Project Audit

## Scope and structure

The project root contains the React/Vite storefront directly. There is no backend directory, no HTTP API client, no MongoDB configuration, and no database. Keep the existing `src/`, `public/`, root package files, routes, assets, and deployment configuration in place. The backend will be added alongside them at `backend/`.

The frontend uses React 19, Vite 8, React Router 7, React Three Fiber/Three.js, GSAP, and Lenis. Its root scripts currently cover the frontend dev server, build, lint, and deterministic Node-based regression tests. Deployment is a static SPA build published from `dist` with Netlify and Vercel fallbacks.

## Existing storefront features and integration points

- Routes are declared in `src/App.jsx`: home, categories, product detail, cart, checkout, order receipt/history, wishlist, and Admin.
- `useStore` in `src/App.jsx` owns the catalogue, categories, cart, favorites, orders, stock, listing availability, and all mutations. It synchronizes most local state through browser storage events.
- `src/data/products.js` defines 71 records across 10 categories. IDs are stable numeric values 1–71; slugs are derived from product names. Each product currently has one base variant in `sizes`, an external Unsplash image, ingredients/allergen contact wording, and estimated nutrition.
- Product/category migrations in `src/data/migrations.js` preserve locally edited records and custom categories; cart repricing in `src/data/cartPricing.js` resolves the latest catalogue price.
- `src/data/inventory.js` initializes each product at 10 units when no saved stock exists, applies inventory changes in the browser, and shares stock across variants. `src/data/orderRules.js` defines order transitions and client-side dine-in conflicts.
- `src/pages/CartPage.jsx`, `CheckoutPage.jsx`, `OrderPage.jsx`, and `OrdersPage.jsx` use callbacks/data supplied by `App.jsx`. Checkout supports delivery and dine-in, Indian mobile/PIN validation, and cash-on-delivery/pay-at-café selection. It currently creates an order in browser state and navigates to the receipt.
- `src/services/whatsappOrders.js` composes a user-reviewed WhatsApp message to the store. No automatic WhatsApp sender or payment provider is present.
- `src/pages/AdminPage.jsx` edits products, categories, stock, availability, and order statuses through callbacks. Uploaded images are compressed into browser storage. Admin state and its order notifications are local to the current browser.
- `src/auth/adminAuth.js` is a development-only client-side verifier/session. `src/App.jsx` excludes that gate from production builds; production Admin shows a private-service notice.
- `src/data/nutrition.js` produces estimates for the catalogue and `src/components/NutritionFacts.jsx` labels them as estimated with a disclaimer.

## Browser storage and migration constraints

Storage operations are concentrated in `src/App.jsx` and the development Admin code:

| Data | Current key(s) | Backend destination |
| --- | --- | --- |
| Products | `paras-products-v4`, legacy v2/v3 | Product and ProductVariant |
| Categories | `paras-categories-v3`, legacy v2 | Category |
| Cart draft | `paras-cart-v4`, legacy v3 | Remains a non-sensitive client draft |
| Favorites | `paras-favorites-v3` | Remains a non-sensitive UI preference |
| Orders | `paras-orders-v1` | Order and OrderItem snapshots |
| Stock | `paras-inventory-v1` | Inventory and inventory transactions |
| Listing availability | `paras-availability-v1` | Product active/archive state |
| Admin session | `paras-admin-session-v1` in sessionStorage | Replaced by server-authenticated cookies |

There is no project `.env`; the only root environment file is `.env.example`, and it contains comments rather than credentials. The root `.gitignore` already excludes `.env` and `.env.*`, but needs a specific exception for the requested `backend/.env.example`.

The browser's localStorage belongs to each user's browser profile and is not available to this workspace. It may contain owner edits, custom products, order history, or previously saved inventory. Those records must not be silently replaced or inferred as production data. The backend seed can recreate the bundled catalogue, while browser-specific data needs an explicit export/review/import step before production cutover.

## Data contract and known business constraints

- Preserve the existing product IDs, names, base prices, pack labels, category names, image URLs, and estimated nutrition when importing the bundled catalogue.
- The current default stock of 10 is an application default, not verified physical inventory. Production stock must be reconciled by the owner before accepting live orders.
- Product photos are remote Unsplash URLs. Prior visual QA found several photo-to-product mismatches and blocked remote image requests. The source does not establish commercial rights or owner approval.
- Product descriptions, prices, ingredients, allergen statements, and estimated nutrition have not been owner-verified. Nutrition must remain explicitly marked as estimates.
- The current dine-in form offers 12 table names and hourly options from 10:00 AM to 8:00 PM. Browser-side conflict checking only compares identical date/time labels and cannot protect concurrent customers.
- Current browser-side stock checks, order totals, status checks, Admin login, and notifications are not shared or authoritative. All must be revalidated on the server.
- Checkout currently supports cash on delivery or payment at the café only. No successful payment may be implied without server-side provider confirmation.
- The existing WhatsApp flow is a customer-reviewed `wa.me` handoff. Automatic owner notifications require configured WhatsApp Business credentials and an approved business-initiated template.
- Cloudinary, Razorpay, MongoDB, and server authentication credentials are not present. Integrations must fail closed or remain configuration-required when unset.

## Required persistence model

Implement the requested User, Role, Category, Product, ProductVariant, Inventory, Address, Order, OrderItem, Table, Reservation, Payment, NotificationLog, and IdempotencyRecord models. Add Nutrition as a separately linked record and InventoryTransaction/guest-order-access support if needed to preserve the documented business behavior. Use immutable order-item snapshots, unique indexes for stable catalogue identifiers, and database constraints for idempotency and reservations.

MongoDB multi-document transactions require a replica set or sharded deployment. Local development and integration tests must use a replica-set-capable test database; production setup must document Atlas or local replica-set configuration.

## Migration and integration plan

1. Add the backend without moving or replacing frontend files.
2. Seed the bundled 71-product/10-category catalogue idempotently, preserving IDs, base variants, image URLs, and estimated nutrition.
3. Provide a reviewed browser-data export/import path; never automatically import or delete per-browser data.
4. Build versioned, validated, authenticated APIs. The server owns product mutations, stock, totals, orders, reservations, Admin operations, and notification/payment state.
5. Add an explicit centralized frontend API client and async loading/error behavior. Keep only cart drafts and non-sensitive preferences in browser storage.
6. Test with an isolated replica-set test database and fake/disabled external integrations. Do not call live WhatsApp, payment, or image-hosting services in tests.
