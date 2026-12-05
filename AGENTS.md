# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js/Express POS and Khata ledger. `server.js` mounts the API and serves `public/`; `routes/` contains products, orders, customers, and reports endpoints. Business logic lives in `lib/` (pricing, tax, coupons, inventory, ledger, orders, invoices, reports, dates, and JSON storage). `config.js` holds shop and runtime settings. `data/db.json` is the local store; `public/` contains the HTML, browser JavaScript, and CSS. `docs/architecture.svg` diagrams the current application. There is no test directory in this repository.

## Build, Test, and Development Commands

- `npm install` installs dependencies declared in `package.json` (Express and body-parser).
- `npm start` runs `node server.js`; the default port is 3000 and can be overridden with `PORT`.
- `npm test` currently exits with “no test specified”; do not treat it as a passing test suite.

No build, lint, or formatting scripts are configured. For a manual smoke check, start the server and open `http://localhost:3000/`; use the UI to inspect products, preview pricing, and place an order only against disposable data.

## Coding Style & Naming Conventions

Follow the existing CommonJS style (`require`, `module.exports`) and two-space indentation. Route files are lowercase plural resource names (`orders.js`); library modules use lowercase descriptive names (`pricing.js`). Export named functions and keep route handlers focused on request validation/orchestration while putting reusable business rules in `lib/`. Preserve the project’s existing semicolon and single-quote style. No formatter or linter is configured.

## Testing Guidelines

There is no test framework or test suite currently. If adding tests, establish the framework and scripts explicitly, use names that identify the module or behavior (for example, `pricing.test.js`), and cover money rounding, GST slabs, coupon limits, inventory boundaries, and Khata balance changes. Keep test data isolated from `data/db.json`.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so no established commit convention could be confirmed. Use a concise imperative subject (for example, `Fix HSN GST lookup`) and keep changes focused. Pull requests should explain the user-visible change, list validation performed (or note missing tests), link the relevant issue, and include a screenshot for UI changes.

## Security & Data Handling

Do not commit secrets or real customer data. The app writes directly to `data/db.json`; make a backup before manual experiments and avoid concurrent edits. Treat admin configuration and all request inputs as sensitive, and do not expose database exports or credentials in logs or screenshots.
