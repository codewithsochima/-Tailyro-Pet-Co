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

**Agreed payment and currency direction:** The user selected Option A: USD is Tailyro's base product-pricing and checkout charge currency. Customers should see an estimated equivalent in their local currency, but the payment transaction itself is in USD; the customer's card issuer/bank may perform the conversion and apply its own exchange rate or fees. Do not imply that Tailyro can directly charge every customer's local currency under this option. Local estimates must be labelled estimates, show the rate/source and timestamp where practical, and must not change the USD amount sent to the payment provider. Confirm provider country/card eligibility, USD charge support, settlement requirements, fees, and the merchant's eligible USD settlement arrangement before implementing or promising availability. Payment-provider merchant onboarding and account activation must be handled by the eligible adult business owner.

**Implementation implications to design before coding:**
- Persist product prices and order/payment amounts in USD using integer minor units (cents) or a suitable exact decimal strategy; avoid floating-point arithmetic for money.
- Store a currency code explicitly on orders and payment records.
- Treat local-currency display as a read-only estimate fetched from a reputable exchange-rate source, with caching/refresh policy and a clear timestamp.
- Never use the display estimate as the payment amount or trust a client-submitted exchange rate.
- Persist provider transaction/reference IDs and verify payment server-to-server before marking payment successful.
- Define payment states and webhook/idempotency handling before changing order state.
- Design stock reservation/release/restoration and refund handling together with the payment lifecycle.

**Important current limitation:** Online payment, exchange-rate display, and stock management are not implemented. Checkout currently creates an order with PENDING payment status and does not collect payment or change stock. Existing order creation currently hardcodes currency as USD; audit and update the relevant backend/frontend code before payment implementation. Do not represent current checkout as paid or local estimates as available.

**Next step:** Continue payment-provider and lifecycle design for USD-denominated checkout with local-currency estimates. Confirm provider support and merchant eligibility from current official documentation, then define payment states, payment verification/webhooks, refund behavior, stock lifecycle, and exact data model. Before code changes, audit the current GitHub `main` files. Do not begin the customer dashboard until payment workflow design and admin order management are stable.

## Deferred work — complete in the agreed sequence

### 1. Finish admin order management
- [x] Implement readable, unique order numbers in format `TLY-YYYYMMDD-0001`; database `id` remains unchanged.
- [x] Backfill existing readable order numbers deterministically and seed per-day counters.
- [x] User applied migration, completed backend build, and confirmed readable order numbers display correctly.
- [x] User created consecutive same-day orders and confirmed sequence incremented from `0002` to `0003`.
- [x] Implement protected admin order-status endpoint with server-side transition validation and optimistic concurrency.
- [x] Add order-status history with administrator, optional note, and timestamp.
- [x] Add admin dashboard controls for valid next statuses and status history.
- [x] Define valid transitions and terminal states.
- [x] User applied status-history migration and confirmed backend/frontend builds passed.
- [x] Browser-test status transitions, immediate history, and persistence.
- [x] Confirm terminal UI protection for DELIVERED, REJECTED, and CANCELLED.
- [x] Test backend rejection of CANCELLED → APPROVED; authenticated API returned HTTP 409 and expected message.
- [x] Verify same-day order-number increment from `0002` to `0003`.
- [x] Agree on USD base pricing and USD checkout charge with estimated local-currency display; actual charge remains USD and issuer conversion may apply.
- [ ] Verify current payment provider support, country/card eligibility, USD charge and settlement requirements, and fees against official provider documentation; adult business owner handles merchant onboarding.
- [ ] Design USD money storage, local estimate source/cache/timestamp, and currency data model.
- [ ] Define payment states and safe handling for pending, successful, failed, abandoned, refunded, and disputed payments as supported by the chosen provider.
- [ ] Design server-side payment verification, signed webhook validation, idempotency, and payment/order reconciliation. Never trust browser-only success.
- [ ] Define paid-order rejection/cancellation behavior, refund initiation, refund status tracking, and admin visibility.
- [ ] Define stock reservation, deduction, release, and restoration alongside payment and cancellation handling. Current checkout does not decrement stock.
- [ ] Implement payment integration only after provider and lifecycle design are agreed.
- [ ] Browser-test complete payment and order lifecycle in provider test environment before considering live payments.
- [ ] Browser-test admin order updates across the full intended lifecycle.

### 2. Customer dashboard — only after payment workflow design and admin order management are stable
- [ ] Build a customer dashboard separate from Admin Dashboard.
- [ ] Keep `/customer` as sign-in/registration; after sign-in route to proposed `/customer/dashboard`.
- [ ] Make My Orders a dashboard section, not a separate destination.
- [ ] Add only functional sections; do not add empty/nonfunctional sections.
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
2. Implement directly in GitHub where supported, then tell user to run `git pull origin main`.
3. Work one file at a time where practical and provide complete replacement files, not fragments.
4. Preserve approved UI, routes, and working behavior unless user approves a change.
5. Do not claim a build or test passed until user confirms.
6. Separate build verification from browser/runtime verification.
7. Explain each next step in simple English; avoid scope drift.
8. Keep this tracker updated whenever an item is completed, deferred, or stopping point changes.
