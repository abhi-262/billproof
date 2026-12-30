# Codex Evidence Pack

## Project

BillProof is a solo build for investigating differences between checkout and GST invoice exports. The motivating case involved mismatched invoice and checkout calculations in a point-of-sale app. All bundled examples are synthetic. The release is `dist/billproof.html`.

## Lifecycle record

The following eight stage names are the working labels for this project. The challenge announcement supplied the endpoints Understand and Automate, but did not provide the six intermediate names.

| Stage | Work and evidence |
| --- | --- |
| Understand | Read point-of-sale pricing, invoice, tax, and reconciliation code. Identified differences in slab selection and discount timing. |
| Plan | Defined a local comparison workflow and explicit CSV contract in `docs/design.md` and `README.md`. |
| Build | Created the shared comparison engine, browser workspace, local server, and CLI in `lib/`, `public/`, `server.js`, and `bin/`. |
| Test | Added Node tests for mixed slabs, capped discounts, missing lines, arithmetic, CSV parsing, and server access in `test/`. |
| Review | Reviewed monetary precision, input limits, safe text rendering, spreadsheet formula handling, and the distinction between supplied rates and legal tax decisions. |
| Ship | Generated the portable HTML release with `npm run build`. The release is in `dist/`. |
| Monitor | `bin/monitor.js` checks exports every five seconds and emits a JSON summary when the files change. Its `--once` mode returns status 2 for differences and status 1 for invalid input. |
| Automate | Added `.github/workflows/check.yml` to run tests, rebuild the release, and check that the committed release is current. |

## Model and effort record

Codex thread metadata reports `gpt-6-luna` with medium reasoning effort. This is the setting observed when recording the pack. No per-stage model or effort changes were recorded. Medium effort supported the implementation and review across the stages. Repository inspection informed the design, code editing built the workflow, and local commands verified the tests and release. Record future model changes and their observed effort settings here.

## Verification

Run `npm test` and `npm run build`. Compare the synthetic examples with `node bin/billproof.js examples/checkout.csv examples/invoice.csv --format csv --allow-differences`. The demo has four orders, three requiring review and one matching.

## Submission

Publish this directory as the repository root after reviewing the files. Include the generated release and this evidence pack. The release opens directly in a browser. Add the public repository URL and release link to the submission form once published.

