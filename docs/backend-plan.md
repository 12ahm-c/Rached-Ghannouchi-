# Rached Ghannouchi — Backend Implementation Plan

**Status:** Phase 3 plan  
**Sources of truth:** `cahier_charge.md`, files in `ressources/`, `architecture.md`, and `api-contract.md`.  
**Scope:** Read-only service for the public archive website using Node.js, Express, and MongoDB Atlas. This plan excludes a CMS, accounts, and imports through a public API.

## 1. Goal and Boundaries

The server provides data for the eight pages and unified search through REST/JSON, validates inputs, preserves attribution to content sources, and returns consistent responses and errors. The server remains a single application layer with content modules, separating routes from services and data access.

Do not approve a MongoDB schema, collection names, or raw field names before inspecting the database and resources. Observed resources include the subject's books, studies about him, an audio/video archive, supporting material, quotations, testimonials, a timeline, positions and achievements, and an image index. The files' presence does not mean every record has been imported or descriptive counts are accurate.

## 2. Component Ownership

| Component | Responsibility | Connected to |
|---|---|---|
| Bootstrap / configuration | Start Express, configure environment, MongoDB and CORS, and register middleware in order | All modules |
| HTTP routes/controllers | Define routes, read parameters, call services, and return the response envelope | API contract and content services |
| Validation | Validate query parameters, route identifiers, enums, and text limits | HTTP layer before services |
| Content services | Filtering, sorting, transformation, home page aggregation, and search rules | Controllers and data repositories |
| Content repositories/adapters | Query the database and transform the actual storage schema into public DTOs | MongoDB Atlas and content services |
| Search service | Unify results for data-supported types and include result type and destination | Content repositories and `GET /search` |
| Error/response middleware | Consistent envelope, safe status codes, and hiding internal details | All routes |
| Operational logging | Record errors and operations without secrets or unnecessary copies of content | Application and database |

Implementation folder and file names are decisions for implementation based on the actual repository; this plan defines responsibilities and does not assume an existing application structure.

## 3. Content Modules and Contract Mapping

| Module | Source files | Responsibilities | API |
|---|---|---|---|
| Home aggregation | Results from the modules below | Return available quotation/media/book/milestone sections; do not create demo content. Item selection needs a documented criterion or declared deterministic ordering | `GET /homepage` |
| Biography and timeline | `الخط الزمني الموسّع لحياة راشد الغنوشي ومساره العام.md` | Present available events and filter by verified phases; preserve dates as supplied and do not invent day-level precision | `GET /timeline` |
| Authored books | `كتب.md` | Read the subject's works and available metadata/links | `GET /books/authored` |
| Books about the subject | `ghannouchi_books_about_him_catalog.md` | Keep studies and works about him separate from his own works | `GET /books/about` |
| Historical media | `الأرشيف الوثائقي الموسّع لمرئيات ومشاركات الأستاذ راشد الغنوشي (1981–2022).md` | Preserve media category, date, description, and citation when present; do not mix with supporting media | `/media?type=historical`, `/media/:id` |
| Supporting media | `ghannouchi_supportive_videos_catalog.md` | Manage supporting media, seminars, podcasts, and documentaries according to their source; preserve links as supplied and verify separately | `/media?type=supportive`, `/media/:id` |
| Quotations | `اقتباسات.md` | Preserve quotation text, group/topic, and available citation; do not paraphrase | `GET /quotes` |
| Testimonials | `قالو عنه.md` | Preserve testimonial text, attribution, and reference without changing meaning | `GET /testimonials` |
| Positions and achievements | `مواضيع راشد الغنوشي ومواقفه.md`, `انجازات.txt` | Keep topics/positions and achievements distinguishable in the returned records; validate the brief's combined endpoint mapping against actual data | `GET /positions` |
| Image metadata | `rached_ghannouchi_final_archive.csv` and `ressources/ghannouchi_all_images/` | Match local path/link/description to the corresponding image after inspecting files; do not guess paths or upload through the API | Used by DTOs where applicable; no separate endpoint is currently required |

## 4. Data and DTO Transformation

1. Start with a read-only MongoDB inventory and compare every file source: record counts, fields, encoding, duplicates, links, and actual image files. Do not rely on descriptive counts without verification.
2. Document a clear mapping from each source to available DTO display fields; absent fields remain absent. Preserve quotation and testimonial text and attribution as supplied.
3. Use a stable opaque API identifier after deciding on a suitable method and mapping it to the source record; do not expose raw MongoDB documents or `_id` as part of the public contract.
4. Store/return the original date value as supplied. Do not convert an approximate or textual date to a precise day without evidence. Any internal sort key must not alter the displayed value.
5. Clearly separate authored/about books, historical/supporting media, and positions/achievements. Do not assume every record has a title, date, summary, image, or link.
6. Content import is outside visitor requests. An internal import tool may be prepared in later work after the mapping is approved, but it is not part of this API contract and must not write to the production database while the site runs.

## 5. Routes and Service Behavior

Implement only the routes specified in the canonical `api-contract.md` under `/api/v1`, aligned to `docs/cahier_charge.md`:

- `GET /api/v1/health` returns readiness without exposing configuration or secrets.
- `GET /homepage` aggregates available real content and returns empty sections only when a configured store has no results. Do not guess what “featured/recent” means.
- `GET /timeline`, `/books/authored`, `/books/about`, `/media`, `/quotes`, `/testimonials`, and `/positions` use a service for their type, with only supported pagination and filters.
- `GET /search` applies the types specified in the contract and returns a typed result and section destination with available fields. News is excluded.
- All lists return 200 and `data: []` when there are no matches; a missing detail returns 404.

Use the response envelope `{ success, data, error, meta }`. Validate `page`, `limit` (1–100, default 20), `order`, `type`/`phase` values, `q` length (up to 200 characters), and endpoint-specific parameters at the route. Do not pass field names or MongoDB conditions from the client.

## 6. Security and Operations

- Keep MongoDB details in server environment variables; never print the URI, credentials, or sensitive records in logs.
- Configure CORS for an approved origin list once deployment is selected, and use HTTPS in production.
- Keep 500 messages generic and log the stack internally and safely. Do not return query or collection names or raw database errors to clients.
- Validate all inputs and limit request size to what read-only JSON needs; there is no need to accept multipart data or visitor files.
- Display external links as supplied, with an explicit verification status only if they have actually been checked. Do not make the API a general-purpose link proxy or downloader; that would add an unnecessary SSRF/download surface.
- Serve local image files only from existing, allowed static paths after matching them against the CSV and folder. Never construct file paths from user input.
- There is no visitor authentication, authorization, or role model. Do not add JWT or an editing dashboard.
- There are no established requirements for background jobs, queues, events, notifications, WebSockets, or external integrations. Do not create them for the MVP.
- Caching is not required. Add it only when a clear need is measured, without reducing search accuracy or presenting data as current without a guarantee.

## 7. Testing and Verification During Implementation

This plan defines verification for developers during implementation; it does not mean these tests were run during this documentation phase.

- Unit tests for adapters, parameter validation, and conversion of errors to the response envelope.
- Integration tests for list/detail routes, pagination, filtering, empty results, and 404, using explicitly labeled test data rather than real content displayed to visitors.
- Verify module separation: books about the subject do not mix with his own books, supporting media does not mix with the historical archive, and achievements do not mix with positions.
- Verify source, link, and date are retained through DTO conversion and missing fields are not filled with fabricated values.
- Security check: MongoDB secrets and database details do not appear in a response or client-visible log.
- Do not claim media links work merely because a URL exists; link and copyright checks are separate data and deployment steps.

## 8. Implementation Phases and Order

### Phase A — Data Inventory and Matching

**Deliverables:** Inventory report for file sources and MongoDB, initial mapping for each type, and a log of conflicts, duplicates, missing fields, and links requiring verification.  
**Exit gate:** Confirm the database source and access method and verify whether the repository/records exist. Do not approve final schemas beforehand.

### Phase B — Shared API Foundation

Set up Express/configuration, secure MongoDB connection, CORS for the approved environment, response envelope/errors, validation middleware, and health endpoint. Separate routes/controllers/services/repositories.

### Phase C — Core Read Modules

Implement repositories and DTO mapping first, then services for authored/about books, quotations, testimonials, positions/achievements, media, timeline, homepage, and search. Add only list behavior defined by the canonical contract and backed by verified source fields. Preserve source and category boundaries; do not add detail routes absent from the brief.

### Phase D — Home Aggregation and Search

Implement `/homepage` using existing data only. After measuring fields/indexes, implement `/search` with types actually supported and canonical contract parameters. Document any limitations in Arabic matching or total counts.

### Phase E — Verification and Handoff

Run the unit, integration, and security checks listed above, resolve contract differences, and provide usage, supported fields, and errors for each endpoint. Recheck links, images, and attribution in content records.

## 9. Dependencies and Open Questions

- MongoDB Atlas and its actual schema are not visible in the reviewed files; final repositories, indexes, and search depend on inspection.
- Identifier policy and image matching against the CSV and folder need approval before import.
- Some source links may be external or search pages rather than direct playback links; they require verification, and the backend does not guarantee they work.
- Home page item-selection criteria need a data-backed decision, or the sections remain empty.
- News source and editorial flow are undefined, so news is not included in the plan.
Align future content endpoint names in cahier_charge.md with api-contract.md before implementing content routes; Phase 1 health is aligned.
