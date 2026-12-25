# Phase 6 Tasks — Pre-release Verification, Quality, and Security

**Status:** Local code/security/accessibility/build checks pass, Atlas connectivity and read API checks pass. The supplied Atlas account has write privileges although app routes only read. Phase 6 is **not release-ready** because source fidelity, rights, missing datasets, deployment controls, and browser-level acceptance remain unverified.
**Source:** `docs/master-plan.md` Phase 6, `docs/cahier_charge.md` §§8 and 12, and the acceptance criteria in `docs/backend-plan.md`, `docs/frontend-plan.md`, and `docs/infra-plan.md`.
**Report:** `docs/phase6-acceptance-report.md`.

## Dependency Handoff

- Phases 2–3: The current `ghannouchi` database collections and field shapes were inspected read-only; full-field mappings serve topics/positions, both book collections, quotes, timeline, achievements, testimonials, and both video collections.
- Phases 4–5: UI renders returned API fields recursively, paginates all source records, filters positions by source group, and searches public archive collections. The current database has no tags collection.
- Do not treat the application as release-ready until those real-data gates and the open Phase 6 checks below are complete.

## P6-01 — Backend Security and Error Handling

- [x] Restrict browser CORS to configured exact origins; reject wildcard configuration in the server entry point.
- [x] Review read-only routes, bounded query input, parameter allowlists, and generic public errors.
- [x] Set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`; disable `X-Powered-By`.
- [x] Verify that internal store errors return a generic envelope without exposing their message.
- [x] Confirm there are no public write routes and the browser client has no database connection settings.
- [ ] Use a database user restricted to the `read` role on `ghannouchi`.
- [x] Run the dependency vulnerability audit; no advisories were reported.

**Evidence:** `backend/src/app.js`, `backend/src/server.js`, and backend tests.

## P6-02 — Frontend Accessibility and Responsive Quality

- [x] Add a keyboard skip link to the main landmark and preserve visible high-contrast keyboard focus.
- [x] Keep Arabic as the initial `lang`/`dir=rtl` state and update document language and direction when switching to English.
- [x] Keep form labels, image alt text, navigation labels, and semantic pagination navigation.
- [x] Correct low-contrast small-text colors and verify selected text/focus colors against their surfaces at WCAG AA 4.5:1.
- [x] Add source-level regression checks for these accessibility contracts.
- [ ] Review keyboard operation, focus order, screen-reader output, contrast in rendered states, and mobile/tablet/desktop layouts in a browser.

**Browser review status:** Chrome and Edge are installed, but the managed execution sandbox denies browser IPC initialization before either renders the page (Windows error 5). Static checks do not replace this review.

## P6-03 — Data Fidelity, Assets, and Database Readiness

- [x] Re-run the read-only source inventory: UTF-8 decoding, source files, CSV/image filename matches, and structural discrepancy notes.
- [x] Record that URL presence and a local filename match do not establish availability, attribution, license, or permission to publish.
- [ ] Compare imported records against approved source samples and confirm source/category boundaries.
- [x] Review collection names, approximate counts, one-sample field types, and existing index definitions without printing document content.
- [x] Check effective Atlas privileges; the supplied account is write-capable.
- [ ] Review source mapping, duplicate records, and query plans with the data owner; use a least-privilege read-only account.
- [ ] Verify publication rights and availability for each link/image class; configure and test backup restore only against an approved isolated environment.

**Evidence:** `docs/content-inventory.md`, `docs/content-mapping.md`, and `docs/atlas-inventory.md`. Source and rights checks still need owner review.

## P6-04 — Eight-page and API Acceptance

- [x] Run backend contract tests for route registration, validation, CORS, error envelopes, pagination, empty state, and unavailable-data behavior.
- [x] Run live API smoke checks against the current database: positions 95, authored books 35, books about 24, quotes 80, timeline/achievements 133, testimonials 85, and videos 101.
- [x] Compare each returned public record's top-level source fields against database records; no source fields are missing. `_id` is represented as stable `id` and nested values are serialized recursively.
- [x] Run frontend API-client, route, accessibility, and presentation tests; build the production bundle.
- [x] Verify archive cards select reader-facing fields by content type and do not render collections, database identifiers, or arbitrary DTO properties.
- [x] Verify direct HTTP responses for all eight frontend route paths.
- [ ] Verify every page, filter, search result destination, attribution, link, and verified image against real archive records.
- [ ] Perform browser-driven desktop/mobile interaction and API-state acceptance.

## P6-05 — Performance and Release Controls

- [x] Record the local production bundle output and keep list/search requests paginated.
- [ ] Measure page-load performance on representative devices/connections and verify the brief's performance requirement with the real API.
- [ ] Review Atlas query plans and required indexes after schema inspection; do not invent indexes before inspection.
- [ ] Confirm deployed HTTPS, approved production CORS origins, protected secret/log handling, health checks, and a known rollback artifact after a host is selected.

## Current Verification

- Backend: previously recorded direct test files — **21/21 passed**, including CORS, routes, current collection mappings, and full-field serialization. The aggregate runner previously hit a Windows `spawn EPERM` error.
- Frontend: direct test files — **11/11 passed** across accessibility, API-client, route, and presentation checks. Presentation tests verify that database/collection internals do not enter reader-facing cards.
- Frontend build: `npm.cmd run build` — **passed** after the archive-card redesign.
- Source inventory: `node scripts/inventory-content.mjs` — passed; 10 source files, 77 images, 77 CSV rows, all 77 image filename matches.
- Database connection check: `npm.cmd run db:check` — connected to `ghannouchi`; current archive collection names listed.
- Dependency audit: `npm.cmd audit --json` — 0 reported vulnerabilities.
- Data-backed smoke check: the current database returned 95 positions, 35 authored books, 24 books about, 80 quotes, 133 timeline/achievements, 85 testimonials, and 101 videos.
- Database-to-API comparison: every source record ID and top-level field matched across all nine public source collections; no records or fields were missing.
- Pagination/search smoke check: API pagination returned expected totals; the current search query returned 114 matches at check time.

## Phase 6 Exit Decision

**Not passed.** Atlas connectivity, current-schema API integration, and field-preservation checks pass. The remaining release gates are source/rights review, least-privilege credentials, backup evidence, browser-level accessibility/responsive acceptance, performance measurement, and deployment/rollback settings. No data was written or imported and no deployment was performed.
