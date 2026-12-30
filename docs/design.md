# Design notes

## Problem

A checkout and a printable invoice can disagree even when they describe the same sale. A difference in the GST slab or the timing of a coupon can be hard to find from the grand total alone. Two errors can also offset each other.

## Approach

BillProof compares two CSV exports using the pair of order ID and line ID. It checks HSN, GST rate, gross, discount, tax, and total independently. Each side is also checked for arithmetic consistency. An order is flagged when any line has a finding, even when the order totals agree.

Amounts are parsed into integer paise and rates into hundredths of a percentage point. The tax check allows one paise of rounding difference. Line totals must equal gross less discount plus tax exactly. The report shows invoice minus checkout. Missing lines remain missing and are never filled with zeroes.

## Boundaries

The exports supply the rates and amounts. BillProof does not establish which GST slab is legally correct, infer historical rates, or change invoices. It cannot confirm an order absent from both files. Different line identifiers must be aligned before import. Exported totals for an incomplete order include only the lines present on that side.

The browser and CLI share the same engine. Browser imports stay in memory. The local server serves an explicit asset list and has no data upload endpoint. The portable release embeds the browser assets in one HTML file.

