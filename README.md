# Paras Confectionary

React/Vite storefront with a separate Express/MongoDB API in `backend/`. The API is the source of truth for products, availability, stock, customer accounts and saved addresses, orders, reservations, Admin changes, and payment state. Signed-in customers can manage their profile and addresses at `/account`; the default saved address prefills delivery checkout. The app writes only the cart draft and favorites to browser storage; older browser data is available through the explicit export/review workflow.

## Requirements

- Node.js `20.19+` or `22.12+`
- MongoDB replica set (MongoDB Atlas is suitable). Order, stock, and reservation operations use transactions.
- PowerShell on Windows: run npm as `npm.cmd` if script execution blocks `npm.ps1`.

## Local development

1. Install dependencies from the project root and backend:

   ```powershell
   npm.cmd install
   npm.cmd --prefix backend install
   ```

2. Create `backend/.env` from `backend/.env.example`. Set a replica-set-capable `MONGODB_URI` and two different random secrets of at least 32 characters for `JWT_SECRET` and `JWT_REFRESH_SECRET`. Do not put server secrets in root `.env` or any `VITE_` variable.

   A local standalone `mongod` must be started as a replica set and initialized once (`rs.initiate()` in `mongosh`). Alternatively, use a MongoDB Atlas replica set.

3. Create indexes and seed the bundled catalogue and roles:

   ```powershell
   npm.cmd run db:indexes
   npm.cmd run seed:catalog
   ```

   The seed is insert-only. New products start with the configured `DEFAULT_PRODUCT_STOCK` (zero by default); it does not reconcile physical stock or overwrite existing catalogue edits.

4. Create the first Admin. Set a unique `ADMIN_INITIAL_PASSWORD` of at least 14 characters in `backend/.env`, then run:

   ```powershell
   npm.cmd run seed:admin
   ```

   Remove `ADMIN_INITIAL_PASSWORD` from the environment after the command succeeds. The script refuses to replace an existing account.

5. Start the API and storefront in separate terminals:

   ```powershell
   npm.cmd run dev:api
   npm.cmd run dev
   ```

   The Vite server proxies `/api` to `http://localhost:5000`. Open the URL printed by Vite.

## Local browser-data migration

Browser storage is isolated to each browser profile and cannot be read by the server. In the original browser profile, open `/legacy-data-export.html` and download the JSON export. It is read-only and does not upload or clear browser data; it includes recognized `localStorage` business records and the legacy Admin `sessionStorage` entry. The export can contain customer names, addresses, phone numbers, order history, Admin session material, and owner edits; store and transfer it securely.

Review the export locally, remove obsolete Admin session material, and set `"review": { "approved": true }` only after the owner approves the records. Then copy the reviewed file to a private local path and run a dry run:

```powershell
npm.cmd --prefix backend run import:local-store -- "C:\private\paras-local-store.json"
```

The importer inserts only non-duplicate categories and products. It never updates an existing database record. Imported products are inactive, have zero stock, and require Admin review before activation. Existing local order history, stock, and availability are retained only in the export and are not imported; reconcile those records manually with business records before using the data operationally. Apply only after reviewing the dry-run output:

```powershell
npm.cmd --prefix backend run import:local-store -- "C:\private\paras-local-store.json" --apply
```

Keep a protected backup of the export until reconciliation is complete. Do not commit or publish an export file.

## Validation

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd run test:api
npm.cmd run lint:api
```

The API integration suite uses an isolated MongoDB replica set and does not call live payment, WhatsApp, or image-hosting services.

## Deployment

1. Provision MongoDB Atlas or another production replica-set deployment, restrict network access, and back up the database.
2. Deploy `backend/` on a Node.js `20.19+` or `22.12+` service. Set all server environment variables from `backend/.env.example` in the hosting provider's secret manager. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `CLIENT_URL` to the exact comma-separated storefront origin(s), and unique random JWT secrets. Never expose backend secrets to the static frontend.
3. Before serving traffic, run `npm run db:indexes` and `npm run seed:catalog` against the production database. The seed does not change existing records. Create the initial administrator with the one-time seed command; remove its initial password afterward.
4. Reconcile physical stock to zero or to verified counts in Admin. Review catalogue descriptions, prices, ingredients, allergen content, imagery, nutrition estimates, store hours, and reservation tables before accepting orders.
5. Build the root frontend with `VITE_API_BASE_URL` set to the absolute API base URL (for example, `https://api.example.com/api/v1`). Deploy the generated `dist/` directory with SPA history fallback. Use HTTPS for both origins and configure credentialed CORS by setting `CLIENT_URL` to the exact frontend origin. For cross-origin hosting, use sibling domains (for example, `shop.example.com` and `api.example.com`) and ensure browser cookie policy permits credentialed requests.
6. Configure provider credentials only in backend secrets. Razorpay requires key ID, key secret, and webhook secret; register `https://<api-origin>/api/v1/webhooks/razorpay` for the `payment.captured` event. Cloudinary and WhatsApp remain disabled unless all required values are configured. Verify checkout and webhook delivery from the provider dashboard before announcing online payment.

See [backend OpenAPI documentation](./backend/openapi.yaml) and the [Postman collection](./backend/postman/Paras-Store-API.postman_collection.json) for API details. `GET /api/v1/health` reports API/database availability and is not a substitute for monitoring, backups, or provider checks.

## Important operating limits

- No production database or provider credentials are included. Live deployment, transactions, and provider callbacks must be verified in the operator's environment.
- Initial stock is zero by default; never assume illustrative defaults represent physical stock.
- Nutrition is labeled as estimated. Product photography and business content require owner approval.
- Payment-provider credentials are required to enable Razorpay. Cash and pay-at-café remain the configured storefront payment options.
- WhatsApp delivery requires customer opt-in and an approved business-initiated template.
