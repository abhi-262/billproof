# Repository Guidelines

## Structure

BillProof compares checkout and invoice CSV exports. Keep the shared calculation engine in `lib/reconcile.js`, browser assets in `public/`, and the local server in `server.js`. The CLI lives in `bin/`. Tests live in `test/` and use Node's built-in test runner.

## Development

Run `npm start` to open the local server on port 3000. Run `npm test` after changes. Run `npm run build` to regenerate the portable HTML release in `dist/`.

Use CommonJS, two spaces, and descriptive camelCase names. Keep monetary calculations in integer paise. Preserve the browser and Node exports of the shared engine.

## Data and review

Use synthetic fixtures in commits. Never commit customer exports. Add tests for changes to parsing, rounding, missing lines, or discrepancy detection. Review the generated release after changing browser assets and include it in the same commit.

