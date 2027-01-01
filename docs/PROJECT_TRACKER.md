# Tailyro Pet Co. — Project Tracker

Last updated: 2027-01-01

This file is the persistent checklist for completed work, the current stopping point, deferred improvements, and the final review. Update it as work is completed. Do not start deferred items before their stated sequence. Preserve existing approved storefront UI and working functionality.

## Current project state

- Repository: `codewithsochima/-Tailyro-Pet-Co`
- Branch: `main`
- Local project: `C:\Users\USER\Documents\Tailyro-Pet-Co`
- Frontend: run `npm run dev` from `frontend`.
- Backend: run `npm run dev` from `backend`.
- Frontend URL: `http://localhost:5173/`
- Admin URL: `http://localhost:5173/admin`

## Completed and verified

### Customer authentication
- Email/password registration and sign-in.
- Google sign-in and same-email account linking.
- Customer session persistence, logout, and protected customer area.
- User-tested Google sign-in, email/password registration and sign-in, navigation persistence, logout, and protected route behavior.

### Customer orders and My Orders
- Signed-in checkout associates orders with the authenticated customer; guest checkout remains supported.
- Customer order history endpoint and frontend integration.
- Dedicated `/my-orders` page; unauthenticated visitors are redirected to customer sign-in.
- User confirmed My Orders works and frontend build passed.
- Order history display polish remains deferred (see below).

### Admin authentication
- One-time admin setup endpoint and admin login/session flow.
- On 2026-12-31, the user created the first and only admin account. The previous empty AdminUser table was not a lost account.
- User successfully signed into `/admin`.

### Admin order viewing
- Protected admin order list and individual order detail endpoints.
- Admin dashboard list supports search, status filter, pagination, and viewing order details.
- User tested in browser: all three existing orders appeared; opening each showed the submitted customer details, address, and order information.
- All three initially displayed `PENDING`. This is expected with the current checkout implementation: order creation sets PENDING. Payment processing is not implemented.
- Frontend and backend builds were confirmed passing after their respective integrations.

### Readable order numbers
- Added daily sequential order numbers in format `TLY-YYYYMMDD-0001`; internal database IDs remain unchanged.
- Migration backfills existing orders deterministically and seeds the per-day counter.
- User applied the migration, generated Prisma Client, completed the backend build, and confirmed readable order numbers display correctly in the admin dashboard.
- User created another order on the same date and confirmed the sequence incremented from `TLY-20270101-0002` to `TLY-20270101-0003`; same-day sequential numbering verified.

### Admin order-status management
- Implemented protected status update endpoint with server-side transition validation and optimistic concurrency protection.
- Added status history recording previous/new status, administrator, optional note, and timestamp.
- Admin dashboard offers only valid next statuses and displays audit history.
- Allowed transitions: PENDING → APPROVED/REJECTED/CANCELLED; APPROVED → PROCESSING/CANCELLED; PROCESSING → SHIPPED/CANCELLED; SHIPPED → DELIVERED. DELIVERED, REJECTED, and CANCELLED are terminal.
- User applied the status-history migration, generated Prisma Client, and confirmed both backend and frontend builds passed.
- User browser-tested PENDING → APPROVED and PENDING → REJECTED; status history showed the transition and administrator name.
- User confirmed REJECTED, DELIVERED, and CANCELLED have disabled status controls in the admin UI, preventing further changes.
- Fixed the frontend so successful status updates reload the order detail and its audit history immediately.
- User confirmed status history appears immediately after status changes, without refreshing the page.
- User browser-tested APPROVED → PROCESSING, PROCESSING → SHIPPED, and SHIPPED → DELIVERED; each history entry appeared immediately with its timestamp, and the final DELIVERED status persisted after refresh.
- User browser-tested PENDING → CANCELLED; the update worked as expected.
- User tested an attempted CANCELLED → APPROVED change through the authenticated backend API. The backend returned HTTP 409 Conflict with the expected error message, confirming terminal-state protection is enforced server-side.

## Current stopping point

Admin order viewing and status management are implemented and tested. The main fulfilment transitions, immediate audit-history updates, persistence after refresh, terminal UI protection, backend rejection of invalid transitions, and same-day readable order-number increment have been confirmed by the user.

**Agreed payment and currency direction:** USD is Tailyro's base product-pricing and checkout charge currency. Customers should see an estimated equivalent in their local currency, but the payment transaction itself remains USD; the customer's card issuer/bank may perform conversion and apply its own exchange rate or fees. Do not imply that Tailyro directly charges every customer's local currency under this option. Local estimates must be labelled estimates, show the rate/source and timestamp where practical, and must not change the USD amount sent to the provider. Payment-provider merchant onboarding and activation must be handled by the eligible adult business owner.

**Provider research checkpoint (documentation reviewed 2027-01-01):**
- Paystack is the proposed first provider to evaluate, not yet connected or activated for Tailyro.
- Paystack's current card documentation lists Visa and Mastercard across its supported markets, Verve in Nigeria, and American Express in Nigeria, Kenya, and South Africa. Issuer-issued debit, credit, and prepaid cards are supported where the network/market is available.
- Paystack's supported-currencies documentation lists USD for Nigeria and Kenya. International card acceptance and USD processing remain subject to account eligibility, activation and provider restrictions.
- Paystack's pricing page currently lists international transactions at 3.9% + NGN 100. Its page says international card payments settle in NGN by default, with a USD settlement option through a public pilot for eligible merchants using Zenith Bank domiciliary accounts. Fees and terms can change; recheck before launch.
- Initial integration recommendation: use Paystack-hosted Checkout/redirect rather than collecting card details in Tailyro. This keeps raw card data out of the Tailyro application and reduces PCI scope. Do not implement a custom raw-card form.
- Official references reviewed: https://paystack.com/docs/v2/payments/channels/cards ; https://paystack.com/docs/payments/payment-channels/ ; https://paystack.com/docs/v2/api/supported-currencies ; https://paystack.com/pricing ; https://paystack.com/docs/v2/payments/online/charge-api
- Provider and merchant eligibility, international card activation, USD settlement account requirements, settlement timing, transaction fees and refund fees must be confirmed by the business owner directly with Paystack before live payments. This is research, not a guarantee of approval or universal card acceptance.

**Implementation implications to design before coding:**
- Persist product prices and order/payment amounts in USD using integer minor units (cents) or a suitable exact decimal strategy; avoid floating-point arithmetic for money.
- Store a currency code explicitly on orders and payment records.
- Treat local-currency display as a read-only estimate fetched from a reputable exchange-rate source, with caching/refresh policy and a clear timestamp.
- Never use the display estimate as the payment amount or trust a client-submitted exchange rate.
- Use provider-hosted checkout; never collect or store raw card number, CVV, or expiry details in Tailyro.
- Persist provider transaction/reference IDs and verify payment server-to-server before marking payment successful.
- Define payment states and webhook signature validation/idempotency before changing order state.
- Design stock reservation/release/restoration and refund handling together with the payment lifecycle.



**Current GitHub schema/API audit (2027-01-01; planning only, no application code changed):**
- `OrderStatus` currently has PENDING, APPROVED, REJECTED, PROCESSING, SHIPPED, DELIVERED, CANCELLED; there is no AWAITING_PAYMENT state.
- `PaymentStatus` currently has only PENDING, PAID, FAILED, REFUNDED. It cannot yet represent abandoned, refund-pending, partially-refunded, or disputed cases.
- `Order` already stores currency as a string defaulting to USD and uses Decimal(12,2) for subtotal, shipping, and total. Product variant prices and order-item prices also use Decimal(12,2). The order creation route explicitly sets currency to USD.
- Current checkout creates the order immediately with OrderStatus PENDING and PaymentStatus PENDING, then returns success without starting a payment.
- Current admin status endpoint allows PENDING → APPROVED without checking PaymentStatus. Before payment launch, server-side rules must prevent store approval/fulfilment until payment is verified, and unpaid/expired orders must not enter the fulfilment path.
- ProductVariant has stockQuantity, and checkout checks that requested quantity is currently available, but does not reserve or decrement it. Concurrent checkouts could therefore oversell unless reservation is designed atomically.
- No payment-attempt/transaction model or payment webhook route currently exists.
- Source files audited on GitHub main: `backend/prisma/schema.prisma`, `backend/src/routes/order.routes.ts`, and `backend/src/server.ts`. No source code was changed in this audit.

**Important current limitation:** Online payment, exchange-rate display, and stock management are not implemented. Checkout currently creates an order with PENDING payment status and does not collect payment or change stock. Existing order creation currently hardcodes currency as USD; audit and update the relevant backend/frontend code before payment implementation. Do not represent current checkout as paid or local estimates as available.

**Approved payment and stock design (user approval, 2027-01-01):**
- Customer places an order; the backend calculates the USD total from database prices.
- Stock is reserved safely while the customer completes payment. Expired or failed attempts release the reservation; successful payment commits the stock deduction. Concurrency must be handled so two checkouts cannot claim the same available units.
- Customer is redirected to Paystack-hosted checkout. Tailyro does not collect or store card details.
- The backend independently verifies the provider transaction, including reference, successful status, exact amount, and USD currency, before marking the payment PAID.
- Signed provider webhooks are validated and processed idempotently; duplicate notifications must not duplicate payment or stock changes.
- Only verified paid orders can be approved for fulfilment.
- Failed or abandoned payments may be retried while valid. Late payments after stock reservation expiry require a safe exception path and must never silently oversell.
- Refunds are tracked separately and are only marked complete after provider confirmation. Cancellation/rejection of a paid order must follow the refund policy.
- Keep payment attempts, webhook events, stock reservations, and refunds as separately tracked records related to the existing order. Preserve existing order numbers and historical orders.
- Existing order/payment status meanings and migration treatment must be finalised against production data before any schema migration.

**Database foundation now added to GitHub main (2027-01-01; not yet applied or validated locally):**
- Preserved existing Decimal(12,2) USD money columns; payment attempts and refunds also use Decimal(12,2). Provider amount conversion will be handled in integer minor units at the API boundary.
- Expanded order payment states to include REFUND_PENDING, PARTIALLY_REFUNDED, and DISPUTED while retaining existing states.
- Added PaymentAttempt for multiple attempts/retries per order, with unique provider reference and optional provider transaction ID.
- Added StockReservation and StockReservationItem to record one active/reusable reservation per order, its expiry, and the reserved product variants/quantities.
- Added PaymentWebhookEvent with provider/event deduplication key, stored payload, signature-verification marker, processing state, and optional order/payment links.
- Added Refund records linked to the order and the payment attempt, with provider reference, amount, currency, and lifecycle status.
- Added database checks requiring positive payment/refund amounts and positive reserved quantities.
- Added migration: `backend/prisma/migrations/20270101120000_add_payment_and_stock_lifecycle/migration.sql`.
- User confirmed `npx prisma validate` passed, `npx prisma migrate deploy` successfully applied `20270101120000_add_payment_and_stock_lifecycle`, and `npx prisma generate` successfully generated Prisma Client 7.10.1. The user-provided terminal output ended at `> tsc` without showing the build completion message or exit code, so backend build success remains unconfirmed.
- These are database structures only. Checkout, payment calls, stock reservation logic, webhook processing, refunds, and admin payment UI are not implemented yet.

**Payment implementation preparation (2027-01-01):**
- User confirmed the backend build completed without errors after the payment/stock lifecycle database migration.
- Audited latest GitHub `main` order routes, server middleware, checkout page, order service, app routes, and admin order service.
- Found that OrderItem did not retain the exact ProductVariant ID. Added nullable `OrderItem.productVariantId`, an optional relation to ProductVariant with `onDelete: SetNull`, and the reverse ProductVariant.orderItems relation. This lets new orders preserve the exact stock-keeping variant while leaving historical rows safely null.
- Added migration: `backend/prisma/migrations/20270101123000_link_order_items_to_variants/migration.sql`.
- User confirmed the migration was applied locally, Prisma Client was generated, and the backend TypeScript build completed without errors.
- Updated `backend/src/routes/order.routes.ts` on GitHub main so new order items now save the exact `productVariantId`. Historical order items remain unchanged and may have a null variant link.
- User pulled the order-route change and confirmed `npm run build` passed. Browser testing of new order creation with the saved variant link is still pending.
- Re-audited the latest order route, server setup, Prisma schema, and backend package files on GitHub main. The new order item variant link is present. The current order route still only checks stock; it does not reserve or reduce stock yet. The server currently has no payment route, and no Paystack key is set up.
- Paystack's current docs were rechecked: initialization is server-side via POST `/transaction/initialize` using a secret key and subunit amount; the customer is redirected to the returned authorization URL. Current webhook documentation recommends validating the raw body using the current `Paystack-Signature` scheme (and retaining deprecated `x-paystack-signature` support only during transition). Browser callback alone is not proof of payment. References: https://paystack.com/docs/payments/accept-payments/ ; https://paystack.com/docs/api/transaction/ ; https://paystack.com/docs/payments/webhooks/ .
- No Paystack secret key or merchant account is configured in the application. An eligible adult business owner must manage provider onboarding and configure any server-side credentials; do not share secret keys in chat or put them in frontend code.

**Protected payment-start route added (2027-01-01; backend build and tests pending):**
- Added `backend/src/routes/payment.routes.ts` with `POST /api/payments/:orderId/start`.
- The route checks order ownership using the signed-in customer session for customer orders, or the guest checkout token for guest orders. Guest proof is sent in the `X-Checkout-Token` header and is compared against the stored SHA-256 hash using a constant-time comparison.
- The route takes the amount and email from the saved order, only allows USD orders that are still PENDING, and requires exact saved product-variant links before reserving stock.
- It creates a unique payment attempt and calls Paystack's backend transaction-initialize endpoint. It only returns a validated HTTPS Paystack Checkout URL; the secret key stays on the backend. Existing active attempts with a saved checkout URL are reused to reduce duplicate starts.
- Stock is reserved inside the same database transaction as the payment-attempt record. A clear provider rejection (HTTP 4xx with a negative provider status) marks the attempt failed and releases stock. Network timeouts or unclear provider responses do not release stock because Paystack may have received the request.
- Registered the route in `backend/src/server.ts` and allowed the guest proof header in CORS.
- Added an early configuration check for the optional callback URL, before stock is reserved.
- Important remaining gap: there is not yet a scheduled expiry/release worker, payment verification endpoint, webhook handler, or customer-facing payment redirect. Do not treat this route as a complete payment system or test it with live payment credentials. These pieces must be added before the payment flow is used.
- User must pull and run the backend build. Build and route tests are pending.

**Unpaid-order approval guard added (2027-01-01; build/test pending):**
- Updated `backend/src/routes/order.routes.ts` so the admin status endpoint reads the current payment status inside the transaction.
- The server now rejects PENDING → APPROVED unless `paymentStatus === PAID`, returning HTTP 409 with a clear message.
- The conditional update also checks the payment status has not changed since it was read, to reduce race risk.
- This is a server-side guard; the admin UI is not treated as a security boundary.
- User must pull and run the backend build. Browser/API verification is still pending.

**Payment integration audit checkpoint (2027-01-01):**
- Re-fetched the latest Prisma schema, stock reservation helper, order routes, server setup, Prisma client setup, customer/admin auth middleware, checkout page, and order service from GitHub main.
- Confirmed the payment route does not exist yet. The checkout page still creates an order, stores a guest checkout token in session storage when present, clears the cart, and shows an unpaid order confirmation. It does not start payment.
- Confirmed the stock reservation helper is present and is designed to run inside a database transaction. It reduces available stock at reservation time, restores it on release, and marks it committed after confirmed payment. It is not yet called by any route.
- Found a critical rule to fix before payment launch: the current admin status endpoint still permits PENDING → APPROVED without checking paymentStatus. The server must reject approval unless payment is verified as PAID.
- Server currently uses express.json globally and does not capture a raw webhook body. The Paystack webhook route must receive exact raw bytes before JSON parsing so signature verification can work.
- Rechecked official Paystack docs on 2027-01-01: initialization is a backend request using the secret key and amount in currency subunits, and returns a hosted authorization URL; the secret key must never be sent to the frontend. Current webhook signing uses Paystack-Signature with a timestamp and HMAC-SHA512 over timestamp + '.' + raw body, a 300-second time window, and constant-time comparison. Browser return alone is not proof of payment. References: https://paystack.com/docs/api/transaction/ ; https://paystack.com/docs/payments/accept-payments/ ; https://paystack.com/docs/payments/webhooks/ .
- No payment route or Paystack credentials are configured. Do not put provider secrets in frontend code or share them in chat. Provider onboarding and merchant credentials must be managed by the eligible adult business owner.
- Implementation sequence: first add protected payment-start ownership checks (signed-in session or guest checkout token), create a short stock reservation and payment-attempt record safely, call Paystack outside the database transaction, release stock only when failure is confirmed (not on an ambiguous network timeout), then add server-side verification and signed webhook processing. Also block admin approval of unpaid orders. Add callback UI only after backend verification is in place.

**Next step:** Implement safe, one-time stock reservation and release logic, then connect it to Paystack-hosted payment start and server-side payment checks. The frontend redirect and browser tests follow after the backend pieces are in place. Do not begin the customer dashboard until payment workflow and admin order management are stable.

## Deferred work — complete in the agreed sequence

### 1. Payment integration and order lifecycle
- [x] Complete admin order-management checks: status transitions, audit history, terminal UI protection, API rejection of invalid transitions, and same-day order-number increment.
- [x] Agree on USD base pricing and USD checkout charge with estimated local-currency display; actual charge remains USD and issuer conversion may apply.
- [x] Review Paystack's current official card, channel, currency, pricing and checkout documentation. Record supported networks/markets, USD currency availability, current international fee, and USD settlement pilot conditions above.
- [x] Recommend Paystack-hosted Checkout as the initial integration surface to avoid handling raw card details in Tailyro.
- [ ] Adult business owner to confirm Paystack account eligibility, international card activation, USD settlement/payout requirements, fees, settlement timing and refund terms directly with Paystack. No live merchant onboarding or account credentials should be handled in this development workflow.
- [ ] Finalise exact USD money representation and local estimate source/cache/timestamp (USD order/payment currency is already agreed).
- [ ] Finalise exact payment state names and transitions, including pending, successful, failed, abandoned, refund-pending, refunded, and disputed states where supported.
- [x] Approve server-side verification, signed webhook validation, idempotency, and payment/order reconciliation as mandatory design requirements. Never trust browser-only success.
- [ ] Define paid-order rejection/cancellation behavior, refund initiation, refund status tracking, and admin visibility.
- [x] Approve temporary stock reservation, successful-payment commitment, expiry/failure release, and safe late-payment handling. Current checkout does not decrement stock.
- [ ] Implement payment integration only after provider and lifecycle design are agreed.
- [ ] Browser-test complete payment and order lifecycle in provider test environment before considering live payments.
- [ ] Browser-test admin order updates across the full intended lifecycle.

### 2. Customer dashboard — only after payment workflow design and admin order management are stable
- [ ] Build a customer dashboard separate from Admin Dashboard.
- [ ] Keep `/customer` as sign-in/registration; after sign-in route to proposed `/customer/dashboard`.
- [ ] Make My Orders a dashboard section, not a separate destination.
- [ ] Add only functional, supported sections; do not add empty/nonfunctional sections.
- [ ] Guests must not see signed-in dashboard.
- [ ] Review customer navigation/header links.

### 3. Deferred storefront/customer UI polish
- [ ] When signed in, replace header “Sign in” with customer name and suitable account menu; preserve separate admin sign-in.
- [ ] Improve order confirmation page layout without changing behavior.
- [ ] Improve order-history cards: product name main heading, order number smaller underneath; retain date, quantity, total, and status.
- [ ] Revisit standalone My Orders link when dashboard is ready.

### 4. Final security review — after implementation and testing
- [ ] Review Google ID-token verification and verified-email requirements.
- [ ] Add email ownership verification for email/password registration.
- [ ] Review and implement explicit CSRF token and Origin validation.
- [ ] Replace in-memory rate limiting with bounded/shared persistent rate limiting.
- [ ] Review and implement revocable server-side customer sessions.
- [ ] Add secure password recovery.
- [ ] Review Google account-linking safeguards, concurrency, and recovery policy.
- [ ] Add structured security event logging and monitoring.
- [ ] Investigate and resolve the four high-severity npm audit findings previously observed.
- [ ] Run authentication and authorization security tests.
- [ ] Reassess admin authentication/setup protections.

## Working rules

1. Before every code change, fetch and audit current file(s) from GitHub `main`; GitHub `main` is source of truth.
2. Implement directly in GitHub where supported, then tell the user to run `git pull origin main`.
3. Work one file at a time where practical and provide complete replacement files, not fragments.
4. Preserve approved UI, routes, and working behavior unless user approves a change.
5. Do not claim a build or test passed until user confirms.
6. Separate build verification from browser/runtime verification.
7. Explain each next step in simple English; avoid scope drift.
8. Keep this tracker updated whenever an item is completed, deferred, or stopping point changes.

**Stock reservation helper added and build-tested (2027-01-01):**
- Added `backend/src/lib/stockReservation.ts` with transaction-only helpers to reserve stock, release/expire a reservation once, and commit a reservation after verified payment.
- Stock is reduced with a guarded database update that only succeeds when enough units remain. A failed item update throws so the caller's full transaction can roll back.
- Releasing an ACTIVE reservation first changes its state inside the same transaction, then restores the held quantities. Repeat release calls do not restore stock twice.
- An active, unexpired reservation can be reused only when its saved variant IDs and quantities match the order. A committed reservation cannot be reused.
- User confirmed the backend build passed after pulling the helper. It is not yet connected to checkout or payment start, and it has not yet been browser-tested. Next, audit the latest payment-related backend files and connect reservation to the payment start flow with safe expiry handling.


**Guest checkout proof added and browser-tested (2027-01-01):**
- Added nullable `Order.checkoutTokenHash` and migration `backend/prisma/migrations/20270101130000_add_guest_checkout_proof/migration.sql`. Existing orders remain valid because the new field is nullable.
- New guest orders receive a cryptographically random 256-bit checkout capability. The backend stores only its SHA-256 hash; the raw value is returned once in the order-creation response.
- Signed-in orders do not need this guest capability because later payment actions will use the verified customer session and match the order's customer ID.
- The frontend keeps the guest capability in tab-scoped session storage under a key based on the order ID. It is not put in a URL or shown on screen. This is only preparation; no payment endpoint uses it yet.
- The raw capability must be required by future guest payment-start/status endpoints and compared safely against the stored hash. Never accept an order ID alone as proof.
- User confirmed `npx prisma validate` passed, migration `20270101130000_add_guest_checkout_proof` applied successfully, and `npx prisma generate` completed successfully (Prisma Client 7.10.1).
- User confirmed the backend TypeScript build (`npm run build`) passed and the frontend TypeScript/Vite production build (`npm run build`) passed.
- User completed both browser checkout tests after the guest proof change: guest checkout while signed out created order `TLY-20270101-0004`; signed-in checkout created order `TLY-20270101-0005`. Both reached the existing order confirmation flow. Database, build, and browser checks for this change are now confirmed.
- No payment is started and the cart/checkout behavior remains as before. Stock reservation is not yet connected.


**Latest payment backend build check (2027-01-01):**
- User pulled the latest payment-start route, server registration/CORS update, and unpaid-order approval guard from GitHub main.
- User confirmed `npm run build` in the backend passed.
- This confirms TypeScript compilation only. Payment route behavior, the unpaid-approval API guard, payment verification, signed webhooks, automatic expiry/release, and browser payment flow have not yet been tested or completed.
- Next: add safe reservation expiry/reconciliation and server-side payment verification/webhook handling before any customer-facing payment button or live credentials.

**Automatic stock reservation expiry added to GitHub main (2027-01-01; backend build confirmed by user):**
- Added `backend/src/lib/stockReservationExpiry.ts` with a bounded batch worker that finds ACTIVE reservations whose expiry time has passed.
- Each candidate is re-read inside a database transaction before any change. The worker skips reservations that are no longer ACTIVE, are no longer expired, belong to an order already marked PAID, or have a successful payment attempt.
- For an expired pending attempt, the worker marks the attempt EXPIRED and then releases the reservation in the same transaction. The existing release helper first makes a conditional ACTIVE → EXPIRED update and restores stock only if that update succeeds, preventing duplicate stock restoration across repeated runs or multiple backend instances.
- Registered a startup sweep and a one-minute periodic sweep in `backend/src/server.ts`. A local overlap guard prevents two sweeps from running at once in the same server process; database conditional updates protect across server instances.
- This worker does not prove that Paystack did not receive a payment. Late successful payments still need the planned verification/webhook and safe reconciliation path. Customer payments must remain disabled until that work is complete.
- Commits: expiry worker `ac162603ba91c8931c0059fc7569e9fdccd33d87`; server schedule `a7725cea4090ed9fd795b1bbab3aff72548db530`; tracker checkpoint `3149f196eb5845f5344509d61142b2e2ecbf78b4`.
- User pulled the changes and confirmed the backend `npm run build` passed.
- Runtime/database tests of expiry, repeated runs, concurrency, and late-payment handling remain pending.
- Added `backend/src/lib/stockReservationExpiry.ts` with a bounded batch worker that finds ACTIVE reservations whose expiry time has passed.
- Each candidate is re-read inside a database transaction before any change. The worker skips reservations that are no longer ACTIVE, are no longer expired, belong to an order already marked PAID, or have a successful payment attempt.
- For an expired pending attempt, the worker marks the attempt EXPIRED and then releases the reservation in the same transaction. The existing release helper first makes a conditional ACTIVE → EXPIRED update and restores stock only if that update succeeds, preventing duplicate stock restoration across repeated runs or multiple backend instances.
- Registered a startup sweep and a one-minute periodic sweep in `backend/src/server.ts`. A local overlap guard prevents two sweeps from running at once in the same server process; database conditional updates protect across server instances.
- This worker does not prove that Paystack did not receive a payment. Late successful payments still need the planned verification/webhook and safe reconciliation path. Customer payments must remain disabled until that work is complete.
- Commits: expiry worker `ac162603ba91c8931c0059fc7569e9fdccd33d87`; server schedule `a7725cea4090ed9fd795b1bbab3aff72548db530`.
- User must pull the changes and run the backend build. Runtime/database tests of expiry, repeated runs, concurrency, and late-payment handling remain pending.


**Separate local test database prepared (2027-01-01):**
- Confirmed the original local database is named `tailyro_db` and is used by the Tailyro store. It must not be used for destructive test setup.
- Created a separate local PostgreSQL database named `tailyro_test_db` in pgAdmin. Confirmed it initially had no public tables.
- Created backend `.env.test` by copying `.env` and changing only the database name to `tailyro_test_db`. Added `.env.test` to `backend/.gitignore`; `git check-ignore .env.test` confirmed it is ignored.
- Verified the test connection reports `current_database() = tailyro_test_db`.
- Ran `npx prisma migrate status` with `DATABASE_URL` loaded from `.env.test`; it found all nine migrations pending.
- User then ran `npx prisma migrate deploy` with the test database URL loaded from `.env.test`. All nine migrations applied successfully to `tailyro_test_db`.
- Live `tailyro_db` was not targeted. Next: inspect the test database tables and prepare controlled test records, then test reservation expiry, repeat-run safety, and paid-order protection. Do not enable customer payments; provider verification, webhooks, and late-payment reconciliation are still incomplete.


**Local stock-reservation test results (2027-01-01; isolated test database only):**
- All test scripts were run against `tailyro_test_db`, not the live `tailyro_db`.
- Expired unpaid reservation: PASS. The worker restored the 2 reserved units, marked the reservation and pending payment attempt EXPIRED, and left the paid order's 3 units reserved.
- Repeat expiry run: PASS. Stock stayed at 17; the already-expired unpaid reservation was not restored again.
- Payment succeeds before expiry worker: PASS. The worker skipped the paid order; stock stayed at 18, reservation remained ACTIVE, and payment attempt remained SUCCEEDED.
- Insufficient stock: PASS. A request for 7 units when only 5 were available was rejected with `INSUFFICIENT_STOCK`; stock stayed at 5 and no reservation was created.
- Simultaneous reservations: PASS. Two concurrent requests for 4 units each against 5 available units resulted in one successful reservation, one `INSUFFICIENT_STOCK` rejection, one unit remaining, and exactly one reservation.
- These tests validate the stock reservation and expiry helpers against the local PostgreSQL test database. They do not validate Paystack, real payment verification, webhooks, late-payment reconciliation, or customer-facing checkout.
- Temporary local-only scripts created for this test exercise included: `verify-test-db.cjs`, `inspect-test-db.cjs`, `inspect-test-records.cjs`, `create-stock-test-fixtures.mjs`, `create-stock-test-fixtures.mts`, `run-stock-expiry-test.mts`, `run-stock-expiry-repeat-test.mts`, `test-paid-before-expiry.mts`, `test-insufficient-stock.mts`, and `test-simultaneous-stock.mts`. They are test utilities, not application source, and must not be committed.
- Cleanup is pending: remove these temporary local scripts and remove only the fake test fixtures/data from `tailyro_test_db`. Keep the `.env.test` ignore rule and isolated test database available unless the user separately asks to remove them. Do not touch `tailyro_db`.

**Paystack webhook integration tests (2027-01-01; isolated local test database):**
- User confirmed the backend build passed after pulling the signed webhook implementation, raw-body middleware, and payment-confirmation row-lock changes.
- Started an isolated test server on port 5001 using `.env.test`; independently queried PostgreSQL and confirmed `current_database() = tailyro_test_db`. The live `tailyro_db` was not targeted.
- Invalid modern webhook signature test returned HTTP 401 as expected.
- Valid modern signature test for a non-payment `transfer.success` event returned HTTP 200. Sending the same event twice resulted in one stored webhook event with processing status PROCESSED, confirming duplicate-event idempotency for that event type.
- Successful `charge.success` integration test used a temporary local Express app, a mocked Paystack verification response, and a signed modern webhook. It returned HTTP 200; the order became PAID, the payment attempt became SUCCEEDED, the stock reservation became COMMITTED, the webhook event became PROCESSED, and remaining stock stayed at 8 (no second deduction). All observed states matched the expected success path.
- The successful-payment test used temporary fixtures and a mock provider response; it did not contact Paystack or make a real payment. Temporary test script and fixture cleanup should be confirmed before any further destructive test.
- These checks validate local webhook signature rejection/acceptance, duplicate handling for a non-payment event, and the successful payment confirmation path. They do not constitute live-provider testing, customer-facing checkout/browser testing, or late-payment/refund/reconciliation testing.
- Customer-facing payment must remain disabled until the remaining payment lifecycle, late-payment handling, refunds, admin visibility, and end-to-end test-mode checkout are completed and reviewed. Live provider onboarding and credentials remain the responsibility of the eligible adult business owner.
