# Accountè Admin Dashboard

An admin console for the Accountè marketplace and inventory system, built with React, Vite, Tailwind CSS, and Firebase Realtime Database + Storage.

## What the system does

- **Orders & Fulfillment**: Streams all admin-managed orders (and marketplace orders) from Realtime Database, dedupes them, lets admins approve/complete/reject, and adjusts inventory quantities when orders are approved or reverted.
- **Inventory**: Manage books under `adminPortal/inventory/books`, including image uploads to Firebase Storage. Approved marketplace listings can also be edited and synced.
- **Marketplace approvals**: Review pending listings (`adminPortal/pendingListings`) and publish to `marketplace` or reject/archive.
- **Users**: Live members view from `members`, with status and verification toggles; enriches user data from orders and marketplace listings for better email/name coverage.
- **Payments**: Derived payments from approved/completed orders plus explicit `adminPortal/payments` entries; shows totals, completed/pending volumes, and per-payment details.
- **Reports & moderation**: Ingests `reports` data, allows archiving/deleting reported users, and logs decisions to activity.
- **Activity feed**: Writes notable actions (approvals, completions, inventory changes) to `adminPortal/activityLog` for auditability.

## How data flows (Firebase paths)

- `members/{userId}`: Source of truth for users; buyer details are enriched from here when viewing orders.
- `orders/{userId}/{orderId}` and `sellerOrders/{sellerId}/{orderId}`: Primary order records with items, totals, status.
- `adminPortal/orders/{orderId}`: Admin-facing status mirror; we write normalized order details back here on status changes.
- `adminPortal/inventory/books`: Admin inventory catalog; quantities are decremented/restored on order approval/revert.
- `adminPortal/pendingListings` → `marketplace`: Resell approvals pipeline.
- `adminPortal/payments`: Optional explicit payments that merge with derived payments from orders.
- `marketOrders/{userId}/{orderId}`: Marketplace orders (student-to-student) also surfaced in payments and market orders views.
- `adminPortal/activityLog`: Audit trail of admin actions.

## Tech stack

- React + Vite + Tailwind CSS
- Firebase Realtime Database & Storage
- jsPDF + html2canvas for order PDF exports

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` with Firebase config (see below).
3. Run the dev server:
   ```bash
   npm run dev
   ```

## Environment Variables

These are consumed via `import.meta.env.VITE_FIREBASE_*` (see `src/services/firebase.js` if paths differ in your fork):

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...
```

## Deploying (Firebase Hosting)

```bash
npm install -g firebase-tools
firebase login
firebase init   # choose Hosting, use dist/ as build output after `npm run build`
firebase deploy
```

## Operational notes

- Orders and payments are derived from multiple paths; the app normalizes and dedupes records on the client. Ensure order records include `items`, `total`, `userId`, and `sellerId` where applicable.
- Inventory quantities change when approving/reverting orders—data rules should allow these writes.
- If you see missing buyer names, ensure `members/{userId}` has `firstName`/`lastName` or `email`; the app falls back but benefits from complete member profiles.