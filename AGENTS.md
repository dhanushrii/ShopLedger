# ShopLedger

## Stack

- Node.js with CommonJS, Express 4, and body-parser for JSON requests.
- Express serves static HTML, CSS, and JavaScript from `public/` and renders printable HTML invoices.
- The app persists data in `data/db.json`. Tests use Node's built-in `node:test` runner.

## Module map

- `routes/customers.js` lists customers and recent settlements and records Khata payments.
- `routes/orders.js` lists, retrieves, creates, and cancels orders.
- `routes/products.js` lists and filters products and lists active coupons.
- `routes/reports.js` serves the dashboard, GST reconciliation, cart pricing preview, and admin export.
- `lib/coupons.js` normalizes and validates coupon codes and computes discounts.
- `lib/dates.js` formats dates, normalizes date input, and derives fiscal years.
- `lib/inventory.js` handles product lookup, sellable stock, stock checks, stock updates, and inventory summaries.
- `lib/invoice.js` computes invoice figures from order items and coupons and renders printable HTML.
- `lib/ledger.js` manages customer balances, Khata charges and reversals, and settlements.
- `lib/orders.js` creates, retrieves, filters, and cancels order records.
- `lib/pricing.js` apportions coupon discounts and computes line GST and checkout totals.
- `lib/reports.js` builds dashboard summaries and compares invoice figures with stored order figures.
- `lib/store.js` reads and writes the JSON datastore and maintains audit entries.
- `lib/tax.js` resolves item GST rates and splits GST into CGST and SGST.

## Commands

- Start the app from the repo root with `npm start` (`node server.js`). The default port is 3000.
- Run tests from the repo root with `node --test`.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the modules the ticket is about.
3. Tests must use in-memory data. Never read or write `data/db.json` in tests.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

- Reported issue — Invoice total and GST breakdown do not match what the customer was billed.
- Allowed files are `lib/invoice.js` and, only if truly needed, `lib/tax.js`.
