# ITBIS Computed on Discounted Base (Quotes + "Sin Comprobante")

## Objective
Ensure ITBIS (18%) is consistently computed on the net discounted taxable price across quotes and non-receipt ("sin comprobante") invoices, matching the behavior of the e-CF issuance pipeline (`computeEcfTotals`).

## Problem
In the Dominican Republic tax regime, ITBIS (18%) must be applied to the actual amount paid for taxable goods: `ITBIS = 18% * (taxable price - prorated discount)`.
The e-CF path (`computeEcfTotals` in `lib/fiscal/issuance/totals.ts`) correctly taxes the discounted base. However, two paths previously taxed the gross taxable amount before subtracting discounts, overcharging ITBIS:
1. `computeNoReceiptTotals` in `lib/fiscal/issuance/totals.ts`: calculated `tax = itbisBase * 0.18` on the gross `itbisBase`. Used by "Sin comprobante" mode in `invoice-form.tsx`, `pos-terminal.tsx`, and server-side validation in `actions/invoice-actions.ts`.
2. `components/modules/invoices/invoice-form.tsx` non-fiscal branch (lines 423-432): calculated `taxAmount = applyTax ? taxableSubtotal * 0.18 : 0` on gross `taxableSubtotal`, then `total = subtotal + tax + shipping - discount`. Used for quotes (`isQuoteMode`) and when e-CF is disabled.

Example (Quote #193):
- Gross items: 173,966.00 (all taxable), Discount: 5,279.88.
- Previous (incorrect): Tax 31,313.88, Total 200,000.00.
- Correct: Taxable net 168,686.12, Tax 30,363.50, Total 199,049.62.

## Scope
- `lib/fiscal/issuance/totals.ts`: Update `computeNoReceiptTotals` to prorate the discount across taxable and non-taxable portions by gross share and compute ITBIS on the discounted taxable base.
- `scripts/check-invoice-issuance.ts`: Add test cases for quote #193, mixed taxable/exempt items, zero discount, and parity against `computeEcfTotals`. Keep all existing assertions.
- `components/modules/invoices/invoice-form.tsx`: Replace manual non-fiscal calculation with `computeNoReceiptTotals(subtotal, { shipping: shippingCost, discount, itbisBase })`.

## Constraints
- Do NOT touch, stage or commit `components/layout/top-nav.tsx`. Stage files explicitly by path (`git add <file>`), never `git add -A` or `git add .`.
- Do not modify production data, migrations, or any files outside the specified scope.
- Never weaken or delete existing assertions.
- TDD mode: OFF - source: project ODD electronic-invoicing doc; runner: `npx tsx scripts/check-invoice-issuance.ts`.
- English for code, comments, documentation, and commit messages. Conventional commits without AI attribution or "Co-Authored-By".
- Do not push.

## Checks
- `npx tsx scripts/check-invoice-issuance.ts`
- `npx tsx scripts/check-issuance-mapper.ts`
- `npx tsc --noEmit`
- `npx eslint lib/fiscal/issuance/totals.ts scripts/check-invoice-issuance.ts components/modules/invoices/invoice-form.tsx` (Note: `components/modules/invoices/invoice-form.tsx` has 1 pre-existing error `react-hooks/set-state-in-effect` on the initialData sync effect that exists on base 6aa301c and is out of scope)

## Checklist
- [x] T1 — `computeNoReceiptTotals` taxes the discounted base (`fix(fiscal): compute no-receipt ITBIS on the discounted base` - `a960b7b`)
- [x] T2 — Quote / non-e-CF form uses `computeNoReceiptTotals` (`fix(quotes): compute ITBIS after discount in quote totals` - `72190f0`)

## Acceptance Criteria
- `computeNoReceiptTotals` maintains identical signature and return interface.
- Discount is prorated proportionally to `itbisBase / gross`; ITBIS is 18% of the net taxable base (`taxableNet = max(0, round2(itbisBase - taxableDiscount))`).
- `scripts/check-invoice-issuance.ts` verifies quote #193 numbers (tax 30,363.50, total 199,049.62) and parity with `computeEcfTotals`.
- Quote / non-e-CF form computes identical totals to `computeNoReceiptTotals`.
- All checks pass cleanly (exit code 0).

## Progress
- 2026-11-28: T0 completed. Task specification created and Engram mirror initialized (`odd/itbis-after-discount/tasks`). Direct route: agy.
- 2026-11-28: T1 completed (`a960b7b`). Updated `computeNoReceiptTotals` in `lib/fiscal/issuance/totals.ts` to prorate discount against `itbisBase` and compute ITBIS on the discounted net. Added assertions to `scripts/check-invoice-issuance.ts` covering quote #193, mixed items, zero discount, and parity with `computeEcfTotals` (27/27 passed).
- 2026-11-28: T2 completed (`72190f0`). Updated `components/modules/invoices/invoice-form.tsx` non-fiscal branch to delegate totals computation to `computeNoReceiptTotals(subtotal, { shipping: shippingCost, discount, itbisBase })` where `itbisBase = applyTax ? taxableSubtotal : null`. Removed dead manual calculation.
- 2026-11-28: Review round 1 completed (`1505ec0`). Resolved R1 and R2:
  - R1: Removed unrelated lint suppression `// eslint-disable-next-line react-hooks/set-state-in-effect` in `components/modules/invoices/invoice-form.tsx` (~line 212), leaving pre-existing error unchanged as on base 6aa301c.
  - R2: Fixed swapped `quantity` and `unitPrice` in `scripts/check-invoice-issuance.ts` parity case (d) to `{ name: "Item 1", quantity: 131.61, unitPrice: 600, taxable: true, isService: false }`. All 27 assertions pass.

## Review round 1

Findings resolved in commit `1505ec0`:
- **R1 – Drop unrelated lint suppression**: Removed `// eslint-disable-next-line react-hooks/set-state-in-effect` in `components/modules/invoices/invoice-form.tsx` (~line 212). The pre-existing lint error on the `initialData` sync effect exists on base 6aa301c and is out of scope for this change.
- **R2 – Fix parity fixture parameters**: Corrected swapped `quantity` and `unitPrice` in `scripts/check-invoice-issuance.ts` parity case (d) to `{ name: "Item 1", quantity: 131.61, unitPrice: 600, taxable: true, isService: false }`.
