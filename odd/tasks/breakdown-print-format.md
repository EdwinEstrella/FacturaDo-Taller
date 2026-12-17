# Window breakdown print format (A4 / Térmica)

## Objective
Let the user choose the print format (A4 or Térmica) for window breakdowns, print silently through the configured Electron printers with a normal print-dialog fallback using the same layout, and share one generic silent-print hook plus one reusable print sheet across calculators and history.

## Problem
1. Window breakdown printing only existed as a browser `window.print()` flow with an 80 mm thermal-only layout hardcoded inside the calculators, so there was no A4 option and no use of the configured silent printers.
2. `hooks/use-invoice-print.ts` mixed generic silent-printing logic (printer config lookup, `printSilent`, toasts, react-to-print fallback) with invoice-specific format types, so breakdowns could not reuse it.
3. Each calculator duplicated the same print markup (main print area + saved-breakdown modal preview), and the history view dialog had no reprint option.
4. Print handlers still used native `alert(...)` popups instead of sonner toasts.

## Scope
- New `hooks/use-silent-print.ts`: `useSilentPrint({ contentRef, format: "ticket" | "a4" })` with the existing printer config lookup, toasts, `extractPrintData` + `window.electron.printSilent`, and fallback to `react-to-print`.
- `hooks/use-invoice-print.ts`: delegates to `useSilentPrint`, mapping `"a4-odoo"` (and `"a4"`) to `"a4"`; invoice behavior unchanged.
- New `components/modules/desglose/breakdown-print-sheet.tsx`: presentational component with forwarded ref exposing the ticket (80 mm) and A4 layouts.
- `components/modules/desglose/sliding-window-breakdown.tsx` (P65/P92) and `app/(dashboard)/desglose/ventana-tradicional/page.tsx`: two print buttons ("Imprimir A4" and "Imprimir Térmica") in the main actions and saved-breakdown modal, hidden off-screen `BreakdownPrintSheet` used for silent print/fallback, duplicated print markup removed, print-handler `alert`s replaced with `toast.error`.
- `components/modules/desglose/breakdown-view-dialog.tsx` and `app/(dashboard)/desglose/historial/page.tsx`: reprint buttons in the dialog footer, `markAsPrinted` only when `printedAt` is null, and list refresh through an `onPrinted` callback.

## Constraints
- Local files only; no database, deploy, network writes, or commits.
- Do not touch `components/layout/top-nav.tsx`, `electron/`, or `graphify-out/`.
- No native popups (`alert`, `confirm`, `prompt`, native `<select>`); use shadcn/ui + sonner.
- Code, comments and identifiers in English; existing Spanish UI text stays in Spanish.
- Do not change calculation, saving, editing, or production logic in the calculators.
- TDD: off (no test runner in the project); checks are `npx tsc --noEmit`, `npx eslint` on changed/created files, `npx tsx scripts/check-fraction.ts`, and `npx tsx scripts/check-sliding-window.ts`.

## Tasks
- [x] T1 Generic `useSilentPrint` hook in `hooks/use-silent-print.ts`; `useInvoicePrint` delegates to it with unchanged invoice behavior (ticket -> `thermalPrinter`, a4/a4-odoo -> `a4Printer`, print resolves after silent print finishes, react-to-print fallback). Route: delegated (opencode writer, reviewed by Claude).
- [x] T2 Shared `BreakdownPrintSheet` component in `components/modules/desglose/breakdown-print-sheet.tsx`: ticket layout reproduces the 80 mm calculator ticket (company header/logo, title, date/time, client/technician, Fab checkbox, dashed separators, summary, footer) and A4 layout prints a single bordered table (`#`, `Ancho x Alto`, `Cab/Riel`, `Lateral`, `Jambas`, `Cab/Alf`, `V. Ancho`, `V. Altura`) at ~11-12pt with total and footer, `@page`-friendly. Route: delegated (opencode writer, reviewed by Claude).
- [x] T3 Calculators (`sliding-window-breakdown.tsx`, `ventana-tradicional/page.tsx`): replace `mostrarImpresion` + `window.print()` with hidden `BreakdownPrintSheet`, add "Imprimir A4" / "Imprimir Térmica" buttons in main actions and saved modal, preserve side-effect order (`markAsPrinted`, reload pending list, clear localStorage in sliding window `handleImprimir`), replace print-handler `alert`s with `toast.error`. Route: delegated (opencode writer, reviewed by Claude).
- [x] T4 History reprint: `BreakdownViewDialog` footer buttons "Imprimir A4" / "Imprimir Térmica" using the hidden sheet + `useSilentPrint`, `markAsPrinted` only when `printedAt` is null, `onPrinted` callback wired in `historial/page.tsx` to reload the list. Route: delegated (opencode writer, reviewed by Claude).
- [x] T5 Material usage per window and per breakdown (display only, no inventory debit): pure logic in `lib/desglose/material-usage.ts`, self-check `scripts/check-material-usage.ts`, `MaterialSummary` component, per-window material line + breakdown summary in A4 `BreakdownPrintSheet` (also redesigned as a print-safe workshop document), summary in history view dialog and both calculators, ticket layout unchanged. Route: delegated (opencode writer, reviewed by Claude).

## T5 Material usage per window and per breakdown (display only, no inventory debit)

Business rules confirmed by the shop owner (2026-12-17), applied to every window type for now:

| Profile (label) | Item field | Pieces per window |
|---|---|---|
| Riel | `resCabRiel` | 1 |
| Cabezal | `resCabRiel` | 1 |
| Lateral | `resLateral` | 2 |
| Llavín y Enganche | `resJambas` | 4 |
| Ruleta | `resCabAlfDiv` | 4 |

- Glass (`resVAnchoDiv` x `resVAltura`, 2 pieces) is NOT aluminum bar: listed separately as `Cristal: 2 pzs de {ancho} x {alto}` only, with no feet, and never added to aluminum totals.
- Inches are summed as `pieces x length`; feet = inches / 12 with 2 decimals (135 5/8" = 11.30 pies). Inches are shown with `decimalToFraction`.
- Example asserted: three windows with `resCabRiel` 45, 45, 45.625 -> Riel total 135.625" = 11.30 pies; Cabezal total the same. One window Villa #1 (`resCabRiel` 45, `resLateral` 23.125, `resJambas` 20.75, `resCabAlfDiv` 22.625) -> 90 + 46.25 + 83 + 90.5 = 309.75" = 25.81 pies.
- Missing `res*` values count as 0 and never throw. This is display-only: it must not debit or write inventory anywhere.
- `lib/desglose/material-usage.ts`: `MATERIAL_PROFILES`, `calculateWindowMaterial`, `calculateBreakdownMaterial`, `inchesToFeet`, `formatFeet`, `formatWindowMaterialLine`, `formatGlassLine`.
- `components/modules/desglose/material-summary.tsx`: presentational table (Perfil | Piezas | Total pulgadas | Total pies) with Riel and Cabezal as separate emphasized rows first, then Lateral / Llavín y Enganche / Ruleta, and a bold grand total row; `variant` (`screen` / `print`) and `size` props. Shown in the A4 sheet, the history "Ver" dialog, and both calculators below the results table when there is at least one window. Ticket layout has no material section.
- A4 polish: header band with company logo (same `normalizeStorageObjectUrl` + `/logo.png` fallback as invoice templates), name, grey RNC/address/phone, bordered title/date/time box; bordered two-column Cliente/Técnico info block plus total de ventanas; cuts table with light grey header, zebra rows, right-aligned `tabular-nums` numeric columns, narrow `#` column, bold `Medida`, and a smaller grey per-window material line (aluminum line + separate glass line) under each row inside a break-avoiding window block; "Consumo de material" bordered summary table; footer with thin rule, "Generado por {company} - {title}" and "Recibido por: ________" signature line. Black/grey on white, ~12 mm A4 portrait margins, base 11 pt, headings 16-20 pt, Tailwind classes + embedded `@media print` styles so styles survive `extractPrintData` and react-to-print.

### T5 checks
`npx tsx scripts/check-material-usage.ts`, `npx tsx scripts/check-fraction.ts`, `npx tsx scripts/check-sliding-window.ts`, `npx tsc --noEmit`, `npx eslint` on every created/changed file (`lib/desglose/material-usage.ts`, `scripts/check-material-usage.ts`, `components/modules/desglose/material-summary.tsx`, `components/modules/desglose/breakdown-print-sheet.tsx`, `components/modules/desglose/breakdown-view-dialog.tsx`, `components/modules/desglose/sliding-window-breakdown.tsx`, `app/(dashboard)/desglose/ventana-tradicional/page.tsx`).

## Acceptance criteria
- Choosing "Imprimir A4" prints the A4 layout through the configured A4 printer; "Imprimir Térmica" prints the 80 mm ticket layout through the configured thermal printer.
- When Electron or the selected printer is unavailable, the normal print dialog opens with the same layout.
- Invoice, POS and payment-receipt printing still use the same config lookup, `printSilent`, and react-to-print fallback path via `useInvoicePrint`.
- No `window.print()` or duplicated printable markup remains in either calculator; print-handler native `alert`s are gone.
- History view dialog reprints in either format without marking an already-printed breakdown again, and refreshes the list after marking it as printed.
- `npx tsc --noEmit`, ESLint on created/changed files, and all tsx self-checks (`check-fraction`, `check-sliding-window`, `check-material-usage`) pass.
- Material usage per window/breakdown is shown in the A4 sheet, history view dialog, and both calculators, with glass listed separately and no inventory writes.

## Checks
`npx tsc --noEmit`, `npx eslint "hooks/use-silent-print.ts" "hooks/use-invoice-print.ts" "lib/desglose/material-usage.ts" "scripts/check-material-usage.ts" "components/modules/desglose/material-summary.tsx" "components/modules/desglose/breakdown-print-sheet.tsx" "components/modules/desglose/sliding-window-breakdown.tsx" "app/(dashboard)/desglose/ventana-tradicional/page.tsx" "components/modules/desglose/breakdown-view-dialog.tsx" "app/(dashboard)/desglose/historial/page.tsx"`, `npx tsx scripts/check-fraction.ts`, `npx tsx scripts/check-sliding-window.ts`, `npx tsx scripts/check-material-usage.ts`.

## Progress
- 2026-12-17: T1-T4 implemented. Checks passed: `npx tsc --noEmit` clean; `npx eslint` on created/changed files 0 errors (pre-existing `react-hooks/exhaustive-deps` warning on the sliding window load effect remains); `npx tsx scripts/check-fraction.ts` all assertions passed; `npx tsx scripts/check-sliding-window.ts` all assertions passed. Real printer output could not be verified (no physical printers/Electron configured in this environment).
- 2026-12-17: T5 implemented after checks passed: `npx tsx scripts/check-material-usage.ts` all assertions passed; `npx tsx scripts/check-fraction.ts` and `npx tsx scripts/check-sliding-window.ts` all assertions passed; `npx tsc --noEmit` exit 0 with no output; `npx eslint` on all created/changed files 0 errors (same pre-existing `react-hooks/exhaustive-deps` warning in `sliding-window-breakdown.tsx`). No DB/inventory writes; no commit. A4 print output/fit was not visually verified in a physical printer (no Electron/printer in this environment).
