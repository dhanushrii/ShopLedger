# ShopLedger

ShopLedger is an internal billing, inventory, and Khata ledger app for a shop that sells retail and wholesale. Khata is the customer credit ledger, where the shop records purchases on account and payments against outstanding balances.

## Run locally

Install Node.js 20 or later and npm. From the directory containing `package.json`, run:

```sh
npm install
npm start
```

Open [ShopLedger on localhost](http://localhost:3000). The server uses port `3000` by default. Set the `PORT` environment variable before starting the app to use a different port.

The app reads and writes `data/db.json`, which contains products, orders, customer balances, settlements, and audit entries. Changes made in the app persist in that file. Shop details and defaults for tax, inventory, and coupons are in [`config.js`](config.js).

## What you can do

- **Billing and orders** — Build a bill from the catalog, preview coupon discounts and GST, place or cancel orders, and open printable HTML invoices at `/orders/:id/invoice`.
- **Inventory** — Filter the catalog and review stock, reorder levels, and wholesale reservations.
- **Customer Khata** — View outstanding balances, record payments, and review recent settlements.
- **Reports** — View dashboard summaries and compare invoice figures with the amounts stored in the order ledger.

## Build with Codex session

### 1. Sellable stock and order cancellation

We verified that an order can use the last sellable unit after wholesale reservations are deducted. Cancelling a pending order restores the ordered quantity while preserving reservations. A second cancellation is rejected so the same stock cannot be restored twice. The regression tests cover a product with four units on hand and three reserved, as well as an order that uses up all available stock. See [`test/inventory.test.js`](test/inventory.test.js).

### 2. Invoice totals and GST reconciliation

We changed printable invoices to use the same pricing calculation as checkout. That calculation allocates coupon discounts across line items before applying each item's GST rate, so the discount, GST breakdown, and grand total agree with checkout. The tests cover mixed HSN slabs, `SAVE10` before GST, the `SAVE10` discount cap, and a sale at 18% GST without a coupon. See [`lib/invoice.js`](lib/invoice.js) and [`test/invoice.test.js`](test/invoice.test.js).

### 3. Order history dates and Khata settlements

We updated order history to sort newest first and filter by calendar date across months and years. We also fixed settlement handling so a numeric string such as `"500"` reduces the balance by the same amount as a number. Zero, negative, and non-numeric payments are rejected without changing the ledger. The tests cover a January date range and both accepted and rejected payments. See [`lib/orders.js`](lib/orders.js), [`lib/ledger.js`](lib/ledger.js), and [`test/orders-ledger.test.js`](test/orders-ledger.test.js).

## Run tests

```sh
node --test
```

The tests use Node’s built-in test runner and in-memory fixtures. The suite covers inventory, invoices, and order and ledger behavior.

## Project layout

| Path | Contents |
| --- | --- |
| `server.js` | Express entry point, static file serving, and printable invoice route |
| `public/` | Browser interface built with HTML, CSS, and JavaScript |
| `routes/` | JSON API for products, orders, customers, pricing, and reports |
| `lib/` | Billing, inventory, ledger, reporting, and datastore logic |
| `data/db.json` | Local JSON datastore |
| `test/` | Automated tests |
| [`docs/architecture.svg`](docs/architecture.svg) | Architecture diagram |
