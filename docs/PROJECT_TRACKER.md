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
- User tested an attempted CANCELLED → APPROVED change through the authenticated backend API. The backend returned HTTP 409 Conflict with the expected `That status change is not allowed for this order.` response, confirming terminal-state protection is enforced server-side.

## Current stopping point

Admin order viewing and the status-management UI are implemented and build-verified. The user has confirmed the main fulfilment transitions, immediate audit-history updates, persistence after refresh, and terminal UI protection for DELIVERED, REJECTED, and CANCELLED.

**Agreed business direction:** Tailyro should collect online payment at checkout before the store approves and fulfils an order. The payment provider must verify successful payment on the backend; a browser-only success message is not sufficient. After verified payment, the store reviews/approves the order, then it can move through processing, shipping, and delivery. If a paid order is rejected or otherwise refunded, the system must support a refund process. Stock reservation/deduction and release rules must be designed alongside this lifecycle, not assumed to happen when an admin changes the order status.

**Important current limitation:** Online payment and stock management are not implemented. Checkout currently creates an order with PENDING payment status and does not collect payment or change stock. Do not represent the current checkout as paid.

**Next step:** plan the payment-provider integration and its order/payment/stock lifecycle before implementation. The current code has no payment-provider integration and order creation currently sets currency to USD. Confirm the store's intended customer pricing/charge currency (NGN, USD, or both) before selecting and configuring a provider. Payment-provider merchant account eligibility and onboarding must be handled by the eligible adult business owner. Do not begin the customer dashboard until the payment workflow has been designed and admin order management remains stable.

## Deferred work — complete in the agreed sequence

### 1. Finish admin order management
- [x] Implement readable, unique order numbers in format `TLY-YYYYMMDD-0001`. The database `id` remains unchanged for internal relationships. Admin list/detail, customer order history, and checkout confirmation already display the `orderNumber` field.
- [x] Add a migration that backfills existing orders deterministically (oldest first per UTC date) and seeds the per-day counter without deleting or recreating orders.
- [x] User applied the readable-order-number migration, completed the backend build, and confirmed readable order numbers display correctly in the admin dashboard.
- [x] User created consecutive orders on the same date and confirmed the sequence incremented from `TLY-20270101-0002` to `TLY-20270101-0003`; same-day uniqueness and increment verified.
- [x] Implement admin order-status update endpoint with server-side transition validation and optimistic concurrency protection.
- [x] Add an order-status history table recording previous/new status, administrator, optional note, and timestamp; expose the latest history in order details.
- [x] Add admin dashboard controls for valid next statuses and a visible status-history section.
- [x] Define allowed transitions: PENDING → APPROVED/REJECTED/CANCELLED; APPROVED → PROCESSING/CANCELLED; PROCESSING → SHIPPED/CANCELLED; SHIPPED → DELIVERED. DELIVERED, REJECTED, and CANCELLED are terminal.
- [x] User applied the order-status-history migration, generated Prisma Client, and confirmed backend and frontend builds passed.
- [x] Browser-tested PENDING → APPROVED and confirmed the new status persists after refresh.
- [x] Fixed and verified immediate status-history refresh after a successful update; user confirmed history appears without a page refresh.
- [x] Browser-tested PENDING → APPROVED, APPROVED → PROCESSING, PROCESSING → SHIPPED, and SHIPPED → DELIVERED; verify history entries appear immediately with timestamps and final status persists after refresh.
- [x] Browser-tested REJECTED as a PENDING → REJECTED transition; the history records the change and administrator name.
- [x] Confirmed DELIVERED has no available status dropdown, preventing further changes in the admin UI.
- [x] Confirmed REJECTED has a disabled status dropdown, preventing further changes in the admin UI.
- [x] Browser-tested PENDING → CANCELLED; user confirmed the update worked.
- [x] Confirmed CANCELLED is terminal in the admin UI; user confirmed its dropdown is disabled after cancellation.
- [x] Test backend rejection of invalid transitions through the authenticated API: attempted CANCELLED → APPROVED returned HTTP 409 Conflict with the expected error message.
- [x] Test readable order-number uniqueness with newly created orders; same-day sequence increment from `0002` to `0003` confirmed.
- [ ] Design the payment integration. Admin order-management checks are complete. Current code has no provider integration and hardcodes order currency as USD; confirm intended customer charge currency before provider selection. Agreed direction: customer pays online at checkout; backend verifies payment with the provider; store approval and fulfilment follow verified payment.
- [ ] Define payment states and safe handling for pending, successful, failed, abandoned, refunded, and disputed payments as supported by the chosen provider.
- [ ] Define what happens when a paid order is rejected/cancelled, including refund initiation, refund status tracking, and admin visibility.
- [ ] Define stock reservation, deduction, release, and restoration rules alongside payment and cancellation handling. Current checkout intentionally does not decrement stock.
- [ ] Implement payment integration only after provider choice and lifecycle design are agreed. Do not mark payment successful based only on frontend/client input.
- [ ] Browser-test the complete payment and order lifecycle in the provider's test environment before considering live payments.
- [ ] Browser-test admin order updates across the full intended lifecycle and verify they persist and display correctly.

### 2. Customer dashboard — only after admin order management is completed and tested
- [ ] Build a customer dashboard separate from the Admin Dashboard.
- [ ] Keep `/customer` as the sign-in/registration entry point; after sign-in, route customers to a dashboard (proposed route: `/customer/dashboard`).
- [ ] Make My Orders a section within the customer dashboard, rather than a separate navigation destination.
- [ ] Add only functional, supported sections (potentially profile details, saved addresses, wishlist, security, and Help & Support); do not add empty or nonfunctional sections.
- [ ] Guest visitors must not see a signed-in customer dashboard.
- [ ] Review customer navigation/header links when dashboard is implemented.

### 3. Deferred storefront/customer UI polish
- [ ] When a customer is signed in, replace the header's “Sign in” link with the customer's name and an appropriate account menu/action (for example profile, orders/dashboard, and sign out). Preserve separate admin sign-in.
- [ ] Improve the order confirmation page layout; current presentation was described as unprofessional. Improve spacing, alignment, and information hierarchy without changing order behavior.
- [ ] Improve customer order-history cards: product name should be the main heading; order number should appear smaller underneath; retain date, quantity, total price, and status.
- [ ] Revisit the standalone My Orders header/navigation link when the customer dashboard is ready; My Orders should become a dashboard section.

### 4. Final security review — after implementation and testing
- [ ] Review Google ID-token verification against the configured Google Client ID and verified-email requirements for account creation/linking.
- [ ] Add email ownership verification for email/password registration.
- [ ] Review and implement explicit CSRF token and Origin validation.
- [ ] Replace in-memory rate limiting with bounded/shared persistent rate limiting.
- [ ] Review and implement revocable server-side customer sessions.
- [ ] Add secure password recovery.
- [ ] Review Google account-linking safeguards, concurrency, and recovery policy.
- [ ] Add structured security event logging and monitoring.
- [ ] Investigate and resolve the four high-severity npm audit findings previously observed.
- [ ] Run authentication and authorization security tests.
- [ ] Reassess admin authentication/setup protections as part of the same review.

## Working rules

1. Before every code change, fetch and audit the current file(s) from GitHub `main`; GitHub `main` is the source of truth.
2. Implement directly in the GitHub repository where supported, then tell the user to run `git pull origin main`.
3. Work one file at a time where practical and provide complete replacement files, not fragments.
4. Preserve existing approved UI, routes, and working behavior unless the user approves a change.
5. Do not claim a build or test passed until the user confirms it.
6. Separate build verification from browser/runtime verification.
7. Explain the purpose and consequences of each next step in simple English; avoid scope drift.
8. Keep this tracker updated whenever an item is completed, deferred, or the stopping point changes.
