# Emit TablaSubDescuento for Discounted e-CF Lines (DGII Rejection 2020)

## Objective
Emit the required `<TablaSubDescuento>` block within `<Item>` whenever `<DescuentoMonto>` is present in e-CF XML, resolving DGII rejection error 2020 on discounted lines.

## Problem
DGII rejected production e-CF E310000000002 with:
`2020: El campo TablaSubDescuento de la sección DetallesItems de la línea 1 no es válido`.

In `lib/fiscal/issuance/mapper.ts` (`renderDetallesItems`), `<DescuentoMonto>` was emitted on discounted lines without the corresponding `<TablaSubDescuento>` block required by the DGII schema and XSD specification.

Rejected item from signed XML:
```xml
<PrecioUnitarioItem>600.00</PrecioUnitarioItem><DescuentoMonto>2030.82</DescuentoMonto><MontoItem>76935.18</MontoItem>
```

Required shape in XSD order between `DescuentoMonto` and `MontoItem`:
```xml
<DescuentoMonto>2030.82</DescuentoMonto>
<TablaSubDescuento><SubDescuento><TipoSubDescuento>$</TipoSubDescuento><MontoSubDescuento>2030.82</MontoSubDescuento></SubDescuento></TablaSubDescuento>
<MontoItem>76935.18</MontoItem>
```
The application stores amount discounts, so exactly one `SubDescuento` with `TipoSubDescuento` `$` and `MontoSubDescuento` equal to the line discount (2 decimals) must be emitted. `SubDescuentoPorcentaje` applies only to `%` discounts and is omitted. Lines without discount emit neither `DescuentoMonto` nor `TablaSubDescuento`.

## Scope
- `lib/fiscal/issuance/mapper.ts`: Update `renderDetallesItems` to emit `<TablaSubDescuento>` with `<SubDescuento>` when `line.discount > 0`.
- `scripts/check-issuance-mapper.ts`: Add `TablaSubDescuento` and `SubDescuento` to `CANONICAL_ORDERS` and add Case (l) verifying exact tag order on the real production case (131.61 x 600 and 1 x 95000, discount 4474.00) as well as omission on non-discounted lines.

## Constraints
- TDD mode: OFF - source: project ODD docs; runner: `npx tsx scripts/check-issuance-mapper.ts`.
- English for code, comments, documentation, and commit messages. Conventional Commits without AI attribution or "Co-Authored-By".
- Only touch `lib/fiscal/issuance/mapper.ts`, `scripts/check-issuance-mapper.ts`, `odd/tasks/ecf-sub-discount.md`.
- Do not touch, stage or commit `components/layout/top-nav.tsx` or `graphify-out/`. Stage files by explicit path only.
- Never weaken or delete existing assertions. Do not push. Do not touch the database or Dokploy.

## Checks
- `npx tsx scripts/check-issuance-mapper.ts`
- `npx tsx scripts/check-invoice-issuance.ts`
- `npx tsc --noEmit`
- `npx eslint lib/fiscal/issuance/mapper.ts scripts/check-issuance-mapper.ts`

## Task Checklist
- [x] T1 — Emit `<TablaSubDescuento>` block for discounted lines in `renderDetallesItems` (`fix(ecf): emit TablaSubDescuento for discounted lines` - `72dcf69`)
- [x] T2 — Add assertions to `scripts/check-issuance-mapper.ts` (Case (l) covering real case E310000000002, exact element ordering, and non-discounted lines) (`72dcf69`)
- [x] T3 — Create ODD task documentation and mirror to Engram (`docs(odd): add ecf sub-discount task`)

## Commit Hashes
- `72dcf693bc3054c4772b0b1c315ce56dbec67495`: `fix(ecf): emit TablaSubDescuento for discounted lines`
