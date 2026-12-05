# ShopLedger

ShopLedger is a small point-of-sale, inventory, and customer ledger app. Run `npm install` and `npm start`, then open `http://localhost:3000/`. See [data/README.md](data/README.md) before preprocessing data.

## Future dashboard requirements

- Historical stock snapshots or inventory movement records would support stock trends, stockout duration, and turnover.
- Purchase costs, supplier lead times, and purchase orders would support margin, inventory valuation, and replenishment recommendations.
- A defined completed-sales reporting endpoint with date aggregation and returns handling would support reliable sales trends and comparisons over time.

## Future invoice requirements

- Align invoice tax and discount calculations with the order ledger so that reconciliation differences can be resolved at their source. The invoice currently displays the existing reconciliation notice when totals differ.
