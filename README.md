# BillProof

BillProof is a local GST reconciliation workbench for comparing checkout and invoice exports. It identifies differences in rates, discounts, tax, and totals at the line level, then produces a review report.

## Try it

Open **dist/billproof.html** in a modern browser. The synthetic demo loads automatically. Select an order to inspect its findings, or import two CSV files. Processing happens in the browser and the files are not sent to a server.

For development, install Node.js 18 or later and run

```sh
npm start
npm test
npm run build
```

The server listens on `http://127.0.0.1:3000`. Set `PORT` to change the port. No packages need to be installed.

## Compare exports

Both files use the same header

```csv
order_id,line_id,description,hsn,gst_percent,gross,discount,tax,total
A-1,1,Rice,1006,5,640,0,32,672
```

Use one row per order line and stable order and line IDs across both exports. Amounts are nonnegative INR with up to two decimal places. GST is a percentage, such as 5 or 18. Keep HSN codes as text to preserve leading zeroes. Quoted CSV fields are supported. Each file may contain up to 20,000 data rows and 2 MB of text.

The engine compares supplied values and checks line arithmetic. It allows one paise of rounding difference in the tax calculation and requires exact line totals. A missing line or order is flagged. The tool does not determine the legally applicable GST rate.

## Command line

```sh
node bin/billproof.js examples/checkout.csv examples/invoice.csv --format csv --allow-differences
```

The CLI writes JSON by default. Use `--format csv` for an order summary. Exit status is 0 for a match, 2 for differences, and 1 for invalid input. `--allow-differences` returns 0 after a successful comparison with flags, which is useful for demos and scheduled reports.

## Monitor exports

```sh
node bin/monitor.js examples/checkout.csv examples/invoice.csv --once
node bin/monitor.js examples/checkout.csv examples/invoice.csv
```

The first command prints a JSON summary and exits with the same status codes as the CLI. The second checks every five seconds and emits a new summary when either file changes. Stop it with Ctrl+C. Errors are written to standard error and retried on the next check.

## Release and privacy

The portable HTML contains all required scripts and styles. Rebuild it with `npm run build` after changing browser assets. Downloaded evidence JSON includes line descriptions and amounts. Handle it as business data. The app keeps no imported files after the page closes.

## Project notes

The demo uses synthetic orders inspired by common invoice errors, including a capped discount and mixed GST slabs. See `docs/evidence-pack.md` for the lifecycle record and `docs/design.md` for calculation boundaries.

