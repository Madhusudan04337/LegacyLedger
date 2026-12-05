# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js/Express POS and Khata ledger. `server.js` mounts the API and serves `public/`; `routes/` contains products, orders, customers, and reports endpoints. Business logic lives in `lib/` (pricing, tax, coupons, inventory, ledger, orders, invoices, reports, dates, and JSON storage). `config.js` holds shop and runtime settings. `data/db.json` is source input; `data/db.cleaned.json` is the generated live store. `public/` contains the HTML, browser JavaScript, and CSS. `docs/architecture.svg` diagrams the application. Tests are under `test/`.

## Build, Test, and Development Commands

- `npm install` installs dependencies declared in `package.json` (Express and body-parser).
- `npm run preprocess-data` validates `data/db.json` and, only on success, generates `data/db.cleaned.json`.
- `npm start` runs `node server.js`; the default port is 3000 and can be overridden with `PORT`.
- `node --test test/orders-ledger.test.js` runs the current Node built-in test file. `npm test` is not configured as a real test suite.

No build, lint, or formatting scripts are configured. For a manual smoke check, start the server and open `http://localhost:3000/`; use the UI to inspect products, preview pricing, and place an order only against disposable data.

## Coding Style & Naming Conventions

Follow the existing CommonJS style (`require`, `module.exports`) and two-space indentation. Route files are lowercase plural resource names (`orders.js`); library modules use lowercase descriptive names (`pricing.js`). Export named functions and keep route handlers focused on request validation/orchestration while putting reusable business rules in `lib/`. Preserve the project’s existing semicolon and single-quote style. No formatter or linter is configured.

## Testing Guidelines

There is no test framework or test suite currently. If adding tests, establish the framework and scripts explicitly, use names that identify the module or behavior (for example, `pricing.test.js`), and cover money rounding, GST slabs, coupon limits, inventory boundaries, and Khata balance changes. Keep test data isolated from `data/db.json`.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so no established commit convention could be confirmed. Use a concise imperative subject (for example, `Fix HSN GST lookup`) and keep changes focused. Pull requests should explain the user-visible change, list validation performed (or note missing tests), link the relevant issue, and include a screenshot for UI changes.

## Security & Data Handling

Do not commit secrets or real customer data. Edit/import source data only in `data/db.json`; the app writes to `data/db.cleaned.json`. Preprocessing replaces the cleaned runtime data on success, so back up live transactions before regenerating. See `data/README.md` for the workflow. Treat admin configuration and request inputs as sensitive.
