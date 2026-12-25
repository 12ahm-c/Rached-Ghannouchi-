# Rached Ghannouchi — REST API Contract

**Status:** Contract aligned to `docs/cahier_charge.md` §5; server-side read-only MongoDB mappings use the current `ghannouchi` collections.  
**Scope:** Public, read-only content API under `/api/v1`. Existing records are served from confirmed collections. Missing collections return `503 DATA_SOURCE_UNAVAILABLE`; empty existing collections return a successful empty list.

## 1. Contract Principles

- Node.js + Express serves HTTP/JSON. The browser never connects to MongoDB Atlas.
- The brief's public routes are canonical: `/homepage`, `/timeline`, `/books/authored`, `/books/about`, `/media`, `/quotes`, `/testimonials`, `/positions`, and `/search`. `/taxonomy` supplies the related categories and tags used by the existing archive records.
- `GET /health` remains the Phase 1 application readiness check. It does not report database connectivity.
- The API is read-only. No login, roles, CMS, create/update/delete, upload, import, or public write route is defined.
- Use verified data only. Do not invent featured content, metadata, dates, links, media types, categories, or records.
- Preserve source language, attribution, citation, original date, and original URL when they are in the per-type public field allowlist. Never expose raw MongoDB documents, `_id`, internal foreign keys, source filenames, timestamps, or arbitrary metadata.
- Database schemas shown in `docs/cahier_charge.md` are proposed examples until Atlas is inspected. Collections, indexes, and data coverage must not be treated as verified facts.

## 2. URL, CORS, and Data Availability

Local base URL: `http://localhost:3001/api/v1`. Production URL is not selected. Configure CORS with exact approved frontend origins and use HTTPS in deployed environments.

An unconfigured or unavailable archive data store or a required collection that does not exist returns `503 DATA_SOURCE_UNAVAILABLE`, not `200` with an empty list. Empty lists mean the configured collection was queried successfully and found no matches.

## 3. Response and Error Envelopes

Success:

```json
{
  "success": true,
  "data": [],
  "error": null,
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

Non-paginated success uses `meta: null`. Errors:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INVALID_QUERY",
    "message": "The request parameters are invalid.",
    "fields": { "page": "Must be a positive integer." }
  },
  "meta": null
}
```

| HTTP | Meaning |
|---:|---|
| 200 | Successful read, including a verified empty list |
| 400 | Invalid query parameter |
| 403 | Disallowed CORS origin |
| 404 | Unknown route or requested record, where a detail route is later approved |
| 500 | Unexpected error; generic public message |
| 503 | Archive data store is not configured or unavailable |

## 4. Shared List Parameters

Paginated list routes accept:

| Parameter | Rule |
|---|---|
| `page` | Positive integer; default `1` |
| `limit` | Integer `1`–`100`; default `20` |

Route-specific filters are listed below. Reject unsupported parameters and values with `400 INVALID_QUERY`. Never accept database field names, Mongo expressions, collection names, or connection settings from clients. Do not add sorts or enum values unsupported by verified records.

## 5. Endpoints

### 5.1 Health

`GET /api/v1/health`

Reports application readiness only:

```json
{ "success": true, "data": { "status": "ok" }, "error": null, "meta": null }
```

### 5.2 Homepage

`GET /api/v1/homepage`

Returns quotes, both video collections, authored-book highlights, latest topics/positions, and timeline/achievement milestones from the live collections. Every source field in each returned record is retained in its DTO.

### 5.3 Timeline

`GET /api/v1/timeline?page=&limit=&phase=`

Returns timeline and achievement records together. `phase` is an optional filter over the source phase/title. Preserve each source date value and do not invent day-level precision.

### 5.4 Authored Books

`GET /api/v1/books/authored?page=&limit=`

Returns records from `books_by_ghannouchi` with the approved authored-book DTO fields.

### 5.5 Books About the Subject

`GET /api/v1/books/about?page=&limit=`

Returns records from `books_about_ghannouchi` with the approved book-about DTO fields.

### 5.6 Media

`GET /api/v1/media?page=&limit=&type=&year=`

Combines records from `video_archive` and `supportive_videos`, preserving each collection's source fields. Optional `year` filters match source date fields; `type` filters available source type/category/section values. No streaming or download proxy is provided.

### 5.7 Quotations

`GET /api/v1/quotes?page=&limit=&theme=`

Returns the 80 records in `quotes`, including quote text, source details, analysis, full text, and source metadata.

### 5.8 Testimonials

`GET /api/v1/testimonials?page=&limit=`

Returns the 85 records in `testimonials`, retaining contributor attribution, source text, full text, and source metadata.

### 5.9 Positions and Achievements

`GET /api/v1/positions?page=&limit=`

Returns position records from `topics_and_positions` using the approved position DTO fields. Optional `category` filters by the source `group` field. No tag collection exists in this database; sending a tag filter returns no matches.

### 5.10 Taxonomy

`GET /api/v1/taxonomy`

Returns source groups derived from the `group` values in `topics_and_positions` as filter options. This database has no categories or tags collections, so the API returns an empty tag list and does not fabricate tag records.

### 5.11 Unified Search

`GET /api/v1/search?q={term}&lang=ar|en&page=1&limit=20`

- `q` is required, trimmed, and 1–200 characters.
- `lang` is optional and accepts only `ar` or `en`; source records may contain plain text rather than localized fields.
- Search public archive records from positions, books, quotes, timeline/achievements, testimonials, and videos. Results use the same allowlisted DTOs as their content routes, include a type and stable ID, and link to the matching archive page.
- Do not promise stemming, diacritic normalization, transliteration, or complete bilingual coverage until implemented and measured against the data.
- News and solidarity submissions are not indexed without an approved source and editorial workflow.

## 6. Public DTO Boundary

The API DTO is built from a per-type allowlist in `backend/src/repositories/mongo-archive.store.js`. The allowlists retain source content and reader-facing citation, date, attribution, and link fields used by the current frontend, plus fields needed by existing enrichment and cross-link logic. Internal identifiers, source filenames, timestamps, and unknown top-level or nested metadata are omitted. MongoDB `_id` is represented as public `id`; approved nested ObjectIds and dates are serialized to strings. API-added `type` and `href` fields do not replace source fields. The private `users` collection is never exposed.

When the database schema changes, review each new field against the current UI and public-data contract before adding it to an allowlist. The frontend must not enumerate or recursively render DTO properties, database/collection identifiers, source filenames, null values, or arbitrary nested metadata. Full text may appear in a purpose-built reading view when it is substantive archive content; it must not appear as a generic field dump. External links are labeled unverified unless a verification flag is present.

## 7. Validation and Behavior

- Validate all query parameters before repository access. Bound search text and pagination values.
- Empty results from an available store return `200`, an empty `data` array, and consistent pagination metadata.
- An unavailable/unconfigured store returns `503`; do not represent that condition as an empty archive.
- Return generic errors and do not expose internal query errors, credentials, collection names, or database details.
- Keep source URLs unchanged. Presence of a URL is not proof that it resolves, plays, downloads, or is licensed for reuse.

## 8. Page-to-Endpoint Mapping

| Page | API endpoint |
|---|---|
| Home | `GET /homepage` |
| Biography and timeline | `GET /timeline` |
| Authored works | `GET /books/authored` |
| Studies/books about him | `GET /books/about` |
| Media archive | `GET /media` |
| Quotations | `GET /quotes` |
| Testimonials | `GET /testimonials` |
| Positions and achievements | `GET /positions` |
| Categories and tags for archive records | `GET /taxonomy` |
| Unified search | `GET /search` |

## 9. Unresolved Data Dependencies

1. Current Atlas collection names, approximate counts, sampled field types, and indexes are recorded in `docs/atlas-inventory.md`; source fidelity and least-privilege permissions still need review.
2. Source documents must be checked field by field. Structural heading counts in `docs/content-inventory.md` are not canonical record counts.
3. The position source claims 98 topics while the current structural inventory pattern finds 95; reconcile the source before import.
4. Current search covers localized fields in books, quotes, videos, and articles. English coverage is absent from inspected samples and must not be claimed.
5. Image path and rights, and external media/book link availability, require separate verification.
