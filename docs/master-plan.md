# Rached Ghannouchi — Master Implementation Plan

**Phase:** Phase 6 — Master Plan  
**Status:** Phased implementation roadmap; this does not mean the application, tests, or deployment have been completed.  
**Structural reference:** `cahier_charge.md`; **content source:** files in `ressources/`; **implementation references:** `architecture.md`, `api-contract.md`, `backend-plan.md`, `frontend-plan.md`, `infra-plan.md`.  
**Initial release scope:** Public Arabic RTL reading website with eight pages: home, biography and timeline, books, media, quotations, testimonials, positions and achievements, and unified search.

## 1. How to Use This Plan

- Execute phases in the dependency order below. Do not start work that depends on unavailable data or decisions until that decision's gate is closed.
- Some work within a phase may run in parallel after the API/frontend contract is fixed, but not by bypassing phase gates.
- An acceptance criterion proves implementation is complete only after a test/review demonstrates it. This plan itself does not claim those tests have passed.
- Do not create real content records from fixtures. Any test fixtures must be clearly labeled and must not be published to users.
- The sources contain no estimates for days or audience size; the implementation team will set these after inspecting the repository, data, and resources.
- Use the corresponding file in `principales files/` only as a methodological reference. Define this new project's scope from its current specifications, not the previous project.

## 2. Content Pages and Boundaries

| Page and route | Delivery goal | Content/source to audit | Initial API |
|---|---|---|---|
| Home `/` | Introduce the site, provide discovery links, and show available content sections | Sections from actual records; no authentic-looking placeholder | `GET /api/v1/homepage` |
| Biography `/biography` | Browsable biography and timeline using source-supported phases | `الخط الزمني الموسّع لحياة راشد الغنوشي ومساره العام.md` | `/api/v1/timeline` |
| Books `/books` | Separate authored works from books and studies about him | `كتب.md` and `ghannouchi_books_about_him_catalog.md` | `/api/v1/books/authored`, `/api/v1/books/about` |
| Media `/media` | Browse historical archive and supporting media separately | Documentary archive and `ghannouchi_supportive_videos_catalog.md` | `/api/v1/media` |
| Quotations `/quotes` | Browse/search by source-supported topic | `اقتباسات.md` | `/api/v1/quotes` |
| Testimonials `/testimonials` | Show text with available attribution and source | `قالو عنه.md` | `/api/v1/testimonials` |
| Positions and achievements `/positions` | Separate positions/topics from achievements and milestones | `مواضيع راشد الغنوشي ومواقفه.md` and `انجازات.txt` | `/api/v1/positions` |
| Search `/search` | Search supported content types and label each type | Sources above, using only actual searchable fields | `/api/v1/search` |

There are eight pages, not seven. A news/updates gateway is outside the initial release unless a data source and editorial workflow are approved. Visitor accounts, CMS, file uploads, comments, and a standalone mobile app are also outside scope.

## 3. Implementation Phases and Delivery Gates

### Phase 0 — Confirm Scope and Inventory Readiness

**Goal:** Reduce the risk of starting from unconfirmed requirements/data and create a reviewable implementation baseline.

- **Backend:** Read-only check of Atlas access, collection/field/index names, and connectivity. Establish whether an API exists and record its state without changing production data.
- **Frontend:** Inspect the current repository, any existing page/component routes, and build commands; do not assume a scaffold exists or replace existing files.
- **Database/content:** Inventory all Markdown/TXT/CSV sources and images: actual fields, duplicates, encoding, missing fields, actual record counts, links, and CSV-to-image relationships. Compare descriptive counts to reality without accepting them in advance. Do not define final schemas before inventory.
- **Integration:** Establish source-to-approved-DTO/API-type mapping; record differences and decisions about identifiers, detail records, and search.
- **Infrastructure:** Resolve with the project owner what is needed for Local/Staging/Production, non-production Atlas access, and CORS origin/domain where needed. If no host is selected, develop locally and do not publish publicly.
- **Testing:** Prepare a repeatable data/content checklist and keep mock test data separate from the real archive.
- **Dependencies:** `cahier_charge.md`, `ressources/`, and Phase 1–5 specification files.
- **Expected output:** Inventory report, mapping matrix, written scope decision, and open-question/risk log.
- **Completion criterion:** Secure data access is established or isolated as a blocker; image path mismatch between required `resources/images/` and actual `ressources/ghannouchi_all_images/` is recorded; current tasks.md and cahier_charge.md agree on the eight archive pages. Follow cahier_charge.md for scope.

### Phase 1 — Project Foundation and Contract Connectivity

**Goal:** Set up a buildable and testable foundation without adding out-of-scope features.

- **Backend:** Configure Express, config, shared middleware, `{success,data,error,meta}` response, safe generic error handling, input validation, and `GET /api/v1/health`. Separate routes/controllers/services/repositories.
- **Frontend:** Set up shell, RTL, Arabic, navigation, eight routes, and a central API client; show initial loading/error/empty states. Do not choose an additional library before checking what exists and what is needed.
- **Database:** Configure a server-side connection to an approved non-production Atlas environment without exposing the URI; do not make unapproved schema changes.
- **Integration:** Check local API URL, CORS, health response, and envelope consistency between client/server.
- **Infrastructure:** Use existing or approved development/build commands and secure per-environment settings. Add a safe example settings file only if needed after repository inventory. Do not create CI or choose hosting automatically.
- **Testing:** Unit tests for validation and response/errors, health startup check, and bundle secret check.
- **Dependencies:** Close Phase 0 gate and approve contract boundaries. The shell may be built without real content while data is being resolved.
- **Expected output:** Basic app runs locally, connects to a documented test/real API, and has empty routes with clear states.
- **Completion criterion:** Technologies match React/Vite, Node/Express, and MongoDB Atlas; health endpoint succeeds; client contains no secrets; all eight routes open and navigate.

### Phase 2 — Content Preparation and Safe Transformation

**Goal:** Prepare source content and verify faithful transformation before reading pages rely on it.

- **Backend:** Implement adapters/DTO mapping according to actual fields discovered in inventory and stable identifiers that do not reveal raw database IDs. If needed, an import tool is a separate, limited internal operation, not a visitor API.
- **Frontend:** Prepare components for optional fields and absent source/date/link/image without misleading default text.
- **Database:** Approve schemas/indexes/migrations only based on inventory and review each change before writing; normalize encoding and handle duplicates while preserving provenance and source records. No bulk production import without approval and testing.
- **Integration:** Test round trips/mapping samples for each content type, compare counts/fields before and after, and verify separation between authored/about books, historical/supporting media, and positions/achievements.
- **Infrastructure:** Keep only approved assets from verified sources/paths; do not include a zip or the entire resource folder in the site bundle without a need. Verify usage rights.
- **Testing:** Check Arabic encoding/RTL, duplicates, missing fields, source attribution, URL preservation, and existing/missing image paths.
- **Dependencies:** Phase 0–1 outputs and approved access to database and sources.
- **Expected output:** Documented content repositories/adapters and a verification record set or staged import with a quality report.
- **Completion criterion:** Source references and original text are retained; no field/value/image path is invented; type separation is documented; import quality reports are acceptable. If no DB is available, record the blocked status and do not claim content is published.

### Phase 3 — Core Read API

**Goal:** Deliver content endpoints, lists, and details according to the Phase 2 contract and audited data.

- **Backend:** Implement health, home, timeline events, books, media, quotations, testimonials, positions, achievements, and details as specified in `api-contract.md`. Support pagination/filtering/sorting only where the data and contract allow. Empty lists return `200`; missing details return `404`.
- **Frontend:** Do not finish each independent content view before its corresponding endpoint is ready; development against contract-matching fixtures is allowed when labeled for testing.
- **Database:** Repository queries use discovered schemas and approved indexes; do not accept field names or Mongo expressions from clients.
- **Integration:** Contract tests connect each route to its DTO/status/envelope; verify source/date/link fields only when present.
- **Infrastructure:** Configure Atlas connection and basic connection monitoring in development/staging without exposing database details.
- **Testing:** Unit tests for adapters/validation; route integration tests for pagination, filters, empty results, 404, and generic 500; tests prevent raw document or `_id` exposure.
- **Dependencies:** Phases 0–2; the API contract does not change implicitly.
- **Expected output:** Read-only REST API supporting the eight content pages from available records, with fields and filters established by inventory documented.
- **Completion criterion:** All agreed endpoints work with correct source/DTO; no news or CRUD/upload operations; contract tests pass in a non-production environment.

### Phase 4 — Content Interfaces and Browsing Experience

**Goal:** Deliver the eight pages and a reading experience suitable for Arabic users.

- **Backend:** Resolve known integration defects without expanding the API. Any contract change must be isolated and approved, and dependent contract tests/specs updated before frontend work continues.
- **Frontend:** Build home; biography/six phases; books with two categories; media with two categories; quotations by topic and text search; attributed testimonials; separate positions and achievements; and a basic search results page. Show quotation sources when available, but do not make them the primary browsing criterion. Each section displays API data only.
- **Database:** No content edits in this phase except documented/approved mapping corrections; preserve source content as supplied.
- **Integration:** Connect every page to the right API endpoint, link results to section routes, and ensure there are no decorative non-working buttons/filters.
- **Infrastructure:** Configure public API URL per environment and load verified images at suitable sizes; do not use a CDN/object storage without a decision.
- **Testing:** Manually/automatically test all eight routes, RTL, mobile/desktop, keyboard, loading/empty/error states, external links, and readability of long text.
- **Dependencies:** Phase 1; endpoints and DTO contract ready from Phase 3; reviewed data samples from Phase 2.
- **Expected output:** Complete reading interface connected to available real data; a section without records stays empty with an understandable message.
- **Completion criterion:** All eight `cahier_charge.md` pages exist, core goals/elements are preserved, no fixtures are shown as real, and attribution/RTL/responsiveness pass review.

### Phase 5 — Unified Search and Final Integration

**Goal:** Help users discover supported content without claiming coverage the data cannot provide.

- **Backend:** Implement `GET /api/v1/search` using only contract-defined content types and actually searchable fields; determine search strategy/indexes through testing, not guesswork.
- **Frontend:** Complete query input, type filter, pagination, content-type labels, and section links. Debounce/cancel repeated requests only if supported by the current architecture.
- **Database:** Add/adjust a search index after measuring the query and reviewing impact; do not impose advanced Arabic matching or diacritic normalization without verification.
- **Integration:** Test empty/invalid query, search types, mixed-type results, empty results, pagination, and matching `href`.
- **Infrastructure:** No cache or external search service; monitor performance with existing tools only.
- **Testing:** Verify coverage for books, media, quotations, testimonials, events, positions, and achievements according to actual fields. Exclude news because source and editorial workflow are absent.
- **Dependencies:** Read API, content, and frontend from Phases 2–4.
- **Expected output:** Unified search used in the site and limited to proven types and fields.
- **Completion criterion:** Search results are typed and reach the correct destination; no unsupported/news content; matching and pagination limits are documented.

### Phase 6 — Pre-release Verification, Quality, and Security

**Goal:** Verify functional and non-functional acceptance criteria before any public release.

- **Backend:** Review security/input validation/CORS/errors/secrets/performance query plans; fix only issues within the plan.
- **Frontend:** Audit accessibility, keyboard, contrast, alt text, RTL, and responsiveness; split/load pages using current capabilities without an unjustified new tool.
- **Database:** Audit source fidelity, indexes, duplicates/encoding, and backup/restore when the service/plan is approved; prohibit destructive tests on production data.
- **Integration:** Run full acceptance across all eight pages, search, links, images, and API states; test representative mobile/desktop browsers/devices.
- **Infrastructure:** Confirm HTTPS, CORS, URI and log protection, health, and rollback artifact; do not set unapproved SLA or RPO/RTO targets.
- **Testing:** Run existing unit/integration/contract/build/lint checks; check for secret leakage, data loading, empty results, and errors. Document unavailable tests instead of claiming success.
- **Dependencies:** Phases 3–5 complete.
- **Expected output:** Acceptance report and classified open defects with test evidence.
- **Completion criterion:** Meet `cahier_charge.md` acceptance criteria, especially page correctness, real data, attribution, links, RTL, responsiveness, and secrets; no high-severity release blockers unless approved and documented exceptions exist.

### Phase 7 — Staging, Then Production

**Goal:** Make a controlled and reversible release after Phase 6 tests pass and runtime environment is approved.

- **Backend:** Deploy API with server settings and health check; do not expose a public write endpoint.
- **Frontend:** Deploy static Vite bundle using the approved API URL; test direct access to every route and SPA fallback if the host requires it.
- **Database:** Confirm Atlas URI, least-privilege access, connectivity, and approved backup; no unapproved production migration/import.
- **Integration:** Smoke-test from the actual frontend origin through API to Atlas using permitted published data; check source and link states.
- **Infrastructure:** Stage first, then obtain explicit project-owner approval before production; enable HTTPS, CORS, logs, and health checks; document deployment URL and rollback path after selection.
- **Testing:** Run post-deployment acceptance, check that secrets do not appear in the bundle/logs, and check restore according to approved policy.
- **Dependencies:** Phase 6 gate, host/domain and Atlas plan selection, content and usage-rights approval.
- **Expected output:** Release in the approved environment, non-secret release/config record, and test/rollback record.
- **Completion criterion:** Reach all eight pages and API over HTTPS; data and sources are sound; health and smoke tests pass; rollback is known; project owner approves deployment.

## 4. Parallel Work and Coordination Boundaries

- Frontend can prepare shell pages and display states after the contract is fixed, using labeled fixtures instead of waiting for every record.
- Backend implements mapping and endpoints; do not change contract or DTO shapes during frontend work without a documented change process.
- Data owner inventories/matches sources with human review before import; do not publish assumed or unattributed content.
- Infrastructure does not activate an unplanned external service/account. Hosting/domain/backup choices are decision gates for the project owner.
- Verification Agent reviews specification deliverables after each phase according to `Agents.md`. During implementation, Review/QA checks changes read-only before merge/deployment.
- Stop and escalate if work requires adding a page/role/integration, changing stack/contract/schema, or opening unspecified public access.

## 5. Change Gates and Risks

| Change/risk | Required action | Approval/rollback point |
|---|---|---|
| Add/remove page, feature, or role | Compare with `cahier_charge.md` and record a change request; do not treat it as assumed MVP scope | Project-owner approval and dependent docs updated before implementation |
| Change API, DTO, or filter | Update contract, Backend/Frontend plans, and tests together | Backend + Frontend review; no merge before compatibility testing |
| Change collection/schema/index or import data | Inventory, suitable change/backup plan, staging trial, before/after comparison | Data-owner/project-owner approval; stop release on unexplained differences |
| Deploy or choose provider/domain/secrets | Do not put credentials in specs/prompts; test staging | Human approval before production or paid service/cost |
| Unverified content/image/link | Return to source; if absent, log an Open Question/unavailable state | Do not replace with invented text or file |
| Frontend/API release failure | Stop promotion, save non-secret logs, identify affected release | Restore previous artifact/config; DB changes need a separate authorized restore |
| Atlas connection loss | Show a clear error; do not replace it with samples | Restore connection/previous release after checking secret and network |

## 6. Definition of Initial Release Completion

The first release is ready for acceptance when it meets `cahier_charge.md` §12, including: all eight pages at their routes; the frontend receives real data from an approved database or project source; no placeholder appears as authentic; playback/download links are verified or clearly marked unavailable; search and filters use real data; images use existing paths with suitable fallback; desktop and mobile use; Arabic RTL; no secret exposure; and loading/error/empty states and content attribution wherever available. A feature absent from sources does not pass acceptance by being turned into demo content.

## 7. Assumptions and Open Questions

### Documented, Limited Assumptions

- Structural implementation scope is defined by cahier_charge.md as eight pages; tasks.md now records the same scope.
- Suggested Local → Staging → Production deployment flow is an organizational recommendation, not proof those environments currently exist.
- Fixtures are acceptable for verification only if labeled and not presented as real data.

### Open Questions

1. What are the actual MongoDB Atlas details, and is secure development/test access available?
2. Do source contents match descriptive counts? Which fields, indexes, links, images, and copyright/usage are allowed?
3. Which image path is approved between `resources/images/` in requirements and `ressources/ghannouchi_all_images/` in files?
4. What defines “featured/recent” home page items? Do not rely on an editorial interface/order without a documented source field/rule; the section may remain empty.
5. What Arabic matching and sorting rules does the actual data schema support?
6. Is there an existing implementation repository and what build/CI/deployment commands exist? What host, domain, CORS, backup/restore policy, and publication rights apply?
7. Will news remain outside the initial release? Current sources define no data source or editorial workflow; including news requires a decision and a new source.

## 8. Phase Approval Log

Fill in this table during implementation only; do not treat the current specification as approval or completed implementation.

| Phase | Status at implementation start | Required completion evidence | Approval |
|---|---|---|---|
| 0 — Scope and inventory | Not implemented in this document | Source/data report and scope decision | — |
| 1 — Foundation and contract | Not implemented | Health, routes, secret checks | — |
| 2 — Content preparation | Not implemented | Mapping, quality reports, verification samples | — |
| 3 — API | Not implemented | Contract/unit/integration tests | — |
| 4 — Reading pages | Not implemented | Eight-page and RTL checks | — |
| 5 — Search | Not implemented | Query/type/pagination checks | — |
| 6 — Acceptance and security | Partially implemented; release gate not passed | `docs/phase6-acceptance-report.md`; real-data, browser, performance, and deployment checks remain open | — |
| 7 — Deployment | Not implemented | Smoke test, approval, and rollback point | — |
