# MERN Backend Implementation Plan

## Design decisions

- Keep the current React app at the project root; add a separate ESM Node/Express service under `backend/`.
- Use MongoDB/Mongoose, Zod request and environment validation, JWT-backed HTTP-only cookies, bcrypt password hashing, Helmet, strict CORS, rate limits, and structured non-sensitive errors.
- Version all API routes under `/api/v1`. Use transactions for order creation, stock deduction/restoration, reservations, and idempotency; require replica-set MongoDB for local transactions.
- Use current bundled product definitions as the idempotent catalogue seed source. Preserve IDs and image URLs, mark generated nutrition as estimated, and treat the inherited stock default as unverified until reviewed.
- Keep WhatsApp, Razorpay, and Cloudinary disabled/configuration-required without credentials. Queue notification intent transactionally; never report external delivery or payment success unless confirmed.
- Keep the API authoritative in all environments; surface connection errors rather than silently falling back to browser-owned business data.
- Preserve local browser records using a read-only export and an explicitly approved, insert-only import; never overwrite existing database records or delete browser data.

## Work sequence

1. **Audit and plan** — document current routes, data, localStorage/sessionStorage ownership, integration points, deployment, and migration risks.
2. **Backend foundation** — create the backend package, validated configuration, Express app/server, security middleware, Mongo connection, health endpoint, common response/error helpers, and API version routing.
3. **Persistence and seed** — define all requested Mongoose models and indexes, linked nutrition/variant records, role and guest access, idempotent catalogue/table seeding, and reviewed local-data import support.
4. **Core APIs** — implement customer/Admin auth; public catalogue; Admin catalogue/stock; customer addresses; server-priced checkout; order history and controlled status/cancellation; transactional inventory; dine-in table availability/reservations; idempotency.
5. **External services** — add safe Cloudinary upload validation, optional Razorpay order/signature/webhook handling, and a transactional WhatsApp outbox/worker. Missing configuration remains explicit and safe.
6. **Frontend integration** — add one API client, auth state, an API-backed store and Admin route, async feedback/retries, customer account entry points, and preserve the existing visual design and local cart/favorites preferences.
7. **Verification and documentation** — add isolated database integration tests, OpenAPI/API docs, root setup/deployment guidance, Postman collection, root commands, and run frontend plus backend tests/lint/build/audit.

## API outline

- `GET /api/v1/health`
- `POST /api/v1/auth/register`, `/login`, `/refresh`, `/logout`, `/password`
- `GET /api/v1/auth/me`
- Customer profile and saved-address management under `/api/v1/auth/*`
- `GET /api/v1/categories`, `GET /api/v1/products`, `GET /api/v1/products/:id`
- Admin-only category/product CRUD, archive, stock adjustment/ledger, image upload, orders, reservations, and seed/import controls
- `POST /api/v1/orders`, `GET /api/v1/orders/mine`, `GET /api/v1/orders/:id`, `POST /api/v1/orders/:id/cancel`
- `GET /api/v1/reservations/availability`, reservation create/list/cancel
- Payment order creation, signature/provider verification, and signed Razorpay webhook handling, disabled until configured

## Acceptance gates

- No backend route trusts client-supplied prices, stock, roles, totals, payment status, or order status.
- Repeated idempotency keys cannot duplicate orders or stock mutations; cancellations restore stock once.
- Concurrent stock and reservation requests cannot oversell or double-book.
- Guest order access is capability-based and kept out of URLs; customer/Admin access uses secure cookies and CSRF/origin checks.
- Razorpay capture events are accepted only after raw-body signature verification and are idempotent; amount/currency must match the stored payment.
- Every integration test uses a disposable test database. External notifications, payments, and uploads are mocked or disabled.
- Existing frontend routes and styles remain in place; API-mode failures are visible and never turn into fake success.

## Operational blockers (not code placeholders)

MongoDB URI, fresh administrator credentials, allowed production client origins, WhatsApp Business template credentials, Cloudinary credentials, and Razorpay merchant credentials must be configured by the owner/operator outside source control. Existing browser-local owner data must be explicitly exported and reviewed before any production migration.
