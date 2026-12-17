# Window breakdown fixes + dev license bypass

## Objective
Fix the fractional measurement output on window breakdown cut sheets, align glass height discounts with the shop's discount table, and unblock local development from the license lock screen.

## Problem
1. `app/(dashboard)/layout.tsx` returns `<LicenseLockScreen />` whenever `license.state === "LOCKED"`, which blocks developers running `next dev`.
2. `app/(dashboard)/desglose/ventana-p65/page.tsx` and `app/(dashboard)/desglose/ventana-tradicional/page.tsx` each duplicate a `decimalToFraction` helper whose fraction entries use `num: 1.5`. `Math.round(1.5)` becomes `2`, so 3/32 prints as 1/8 and 3/16 prints as 1/4 on printed cut sheets.
3. The glass height discount does not match the official table: P65 uses 4.75 (4 3/4) instead of 4 7/8 (4.875), and traditional uses 3.875 (3 7/8) instead of 4.
4. P92 glass height discount reads 6.325 in the table (not a valid 1/16 fraction).

## Scope
- `app/(dashboard)/layout.tsx`: skip the lock screen only when `process.env.NODE_ENV === "development"`; keep license prop and warnings unchanged.
- New `lib/desglose/fraction.ts`: shared `decimalToFraction` (nearest 1/16, round half up, reduce, carry, negative prefix) and `parseFraction` (supports hyphenated mixed numbers such as `60-1/2`).
- Replace duplicated local helpers in `ventana-p65/page.tsx` and `ventana-tradicional/page.tsx` with imports from `@/lib/desglose/fraction`.
- `ventana-p65/page.tsx`: `desVAltura` 4.75 -> 4.875 with updated comment.
- `ventana-tradicional/page.tsx`: `desVAlto` 3.875 -> 4 with updated comment.
- New `scripts/check-fraction.ts` self-check.

## Constraints
- Local files only; no database, deploy, or network writes.
- Do not touch `components/layout/top-nav.tsx`.
- Code, comments and identifiers in English; existing Spanish UI text stays as is.
- TDD: off (no test runner in the project); checks are `npx tsc --noEmit`, `npx eslint` on changed files, and `npx tsx scripts/check-fraction.ts`.

## Tasks
- [x] T1 Dev-only bypass of the license lock screen in `app/(dashboard)/layout.tsx` (`bypassLicenseLock` constant gated on `NODE_ENV === "development"`). Route: delegated (opencode writer, reviewed by Claude).
- [x] T2 Shared decimal-to-fraction helpers in `lib/desglose/fraction.ts`, duplicated helpers removed from both breakdown pages, and `scripts/check-fraction.ts` self-check. Route: delegated (opencode writer, reviewed by Claude).
- [x] T3 Glass height discounts match the shop table: P65 `desVAltura = 4.875`, traditional `desVAlto = 4`; no displayed labels found to update. Route: delegated (opencode writer, reviewed by Claude).
- [x] T4 Add P92 window breakdown. 6.325 confirmed by the user as written in the shop table (2026-12-17). Route: delegated (opencode writer, reviewed by Claude).

## Acceptance criteria
- `next dev` renders the dashboard even when `license.state === "LOCKED"`; production builds still show the lock screen.
- `decimalToFraction(20.1875)` returns `"20 3/16"`, `decimalToFraction(0.1875)` returns `"3/16"`, and values rounding to 16/16 carry into the whole number (`29.97` -> `"30"`).
- `parseFraction("60-1/2")` returns `60.5`; existing formats keep their behavior.
- P65 zócalos for ancho `41 3/4` formats as `"20 3/16"`.
- Glass height discounts are 4.875 (P65) and 4 (traditional) with matching comments.
- `scripts/check-fraction.ts` exits non-zero on failure; all listed checks pass.

## Checks
`npx tsx scripts/check-fraction.ts`, `npx tsc --noEmit`, `npx eslint "app/(dashboard)/layout.tsx" "app/(dashboard)/desglose/ventana-p65/page.tsx" "app/(dashboard)/desglose/ventana-tradicional/page.tsx" lib/desglose/fraction.ts scripts/check-fraction.ts`.

## Progress
- 2026-12-17: T1-T3 implemented. Checks passed: `check-fraction` all assertions passed, `tsc --noEmit` clean, `eslint` clean on changed files.
- 2026-12-17: T4 implemented (P92 config, shared component, pure calculation, historial/navigation wiring, checks). Checks passed: `npx tsx scripts/check-fraction.ts` all assertions passed, `npx tsx scripts/check-sliding-window.ts` all assertions passed, `npx tsc --noEmit` clean, `npx eslint` on changed/created files 0 errors (pre-existing `react-hooks/exhaustive-deps` warning on the load effect remains).
