# e-CF reissue and worker hardening

## Objective
Make a DGII-rejected e-CF recoverable from the app and remove the failure modes hit on 2026-11-28 with invoice #117.

## Problem
Invoice #117 (E310000000002) was rejected (2020 TablaSubDescuento, fixed in 72dcf69). Recovering it needed manual production SQL because:
1. DGII never accepts a rejected e-NCF again (`1209: Este número de secuencia ya ha sido utilizado`), and the app has no way to reissue a document with a new e-NCF.
2. `reenqueue_ecf_document` accepts `rejected` documents but keeps `dgiiTrackId`, so the worker skips them (`outbox-worker.ts:219`).
3. The status poll job uses the idempotency key `poll:<documentId>`, so a second submission never gets polled, and the insert error was ignored.
4. The printed stamp uses the latest signed XML even when it belongs to a stale submission, and printing stays enabled for rejected documents.
5. DGII accepted E310000000003 only conditionally: `1273 TelefonoEmisor no es válido` (stored as `+1 (809) 555-1234`, DGII expects `809-555-1234`).
6. The worker logs network failures without the underlying cause, so intermittent "DGII could not be reached" errors cannot be diagnosed.

## Scope
- Mapper: normalize the issuer phone to `XXX-XXX-XXXX` or omit it.
- Worker: per-submission poll key, checked insert, network cause in logs.
- Database: `reissue_rejected_ecf_document` RPC (new e-NCF, same document); `reenqueue_ecf_document` no longer accepts `rejected`.
- App: admin "Reenviar con nuevo e-NCF" action in the invoice preview; printing disabled for rejected documents; stamp only from a signed XML that matches the current e-NCF and a submitted/accepted document.
- Release 1.1.12.

## Constraints
- A rejected e-NCF is never sent again. The old e-NCF is kept in the document event history.
- Production migration and release authorized by the user on 2026-11-28 ("arregla todo ... saca la versión nueva").
- The user asked Claude to implement this directly, without agy.

## TDD
OFF (source: project ODD electronic-invoicing doc). Runners: `npx tsx scripts/check-issuance-mapper.ts`, `npx tsx scripts/check-invoice-issuance.ts`.

## Tasks
- [x] T1 Issuer phone normalized in the mapper + checks. Route: inline. Commit 5495ccb.
- [x] T2 Worker poll key per trackId, checked insert, network cause logged (`detail`). Route: inline. Commit 7bc9048.
- [x] T3 Migration `20261128000000_ecf-reissue.sql` applied to production. Route: inline. Commit 6a53c59.
- [x] T4 Reissue server action + preview UI + print stamp guard (invoice preview and POS). Route: inline. Commit 1f85811.
- [x] T5 Release 1.1.12 (desktop + receptor). Route: inline. Commit 90ed7ed, tag v1.1.12, CI run 46161878873 success, receptor redeployed (1.1.12, worker started); stale container 0acaabba from the manual restart stopped.

## Acceptance criteria
- `+1 (809) 555-1234` renders `<TelefonoEmisor>809-555-1234</TelefonoEmisor>`; an unparseable phone omits `TablaTelefonoEmisor`.
- A rejected invoice can be reissued from the preview by an admin; it gets the next e-NCF, is queued, and is polled to a final status.
- A rejected or re-queued document cannot be printed with a stale QR.

## Checks
`npx tsx scripts/check-issuance-mapper.ts`, `npx tsx scripts/check-invoice-issuance.ts`, `npx tsc --noEmit`, `npx eslint <changed files>`.

## Progress
- Checks: `check-issuance-mapper` 13/0, `check-invoice-issuance` 27/0, `tsc --noEmit` clean, eslint clean on changed files.
- Production: migration applied through the CLI entry script (Windows cmd line limit); `reissue_rejected_ecf_document` granted to `project_admin` only.
  Guard check on accepted document c0f06ad7 (E310000000003): reissue -> `ECF_NOT_REJECTED`, reenqueue -> `ECF_NOT_ELIGIBLE`, E31 `nextNumber` unchanged (4).
- Not covered by automated checks: the worker changes (no worker test harness) and the preview UI (not exercised in the running app).
- Done. Follow-up: exercise "Reenviar con nuevo e-NCF" the next time DGII rejects a document; watch `job_failed` logs for `detail` to find the cause of the intermittent network failures.
