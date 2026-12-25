# Rached Ghannouchi — System Architecture

**Status:** Phase 1 reference draft  
**Scope:** Public Arabic archive website, based on `cahier_charge.md` and the `ressources/` sources in the repository.

## 1. Summary and Architecture Decisions

The project is a public archival and knowledge website presenting Rached Ghannouchi's biography, works, and related materials. The initial solution consists of a React + Vite frontend, a Node.js + Express backend providing a REST API, and MongoDB Atlas for content records. The website is a read-only client; the initial scope has no user accounts, editing permissions, or file uploads.

| Decision | Requirement-based choice |
|---|---|
| System shape | Layered web application with one backend divided into content modules; there is no proven need for microservices |
| Frontend | React and Vite, Arabic by default, RTL and responsive |
| Server | Node.js and Express, REST/JSON, with server-side input validation and error handling |
| Data | MongoDB Atlas; existing collection names and sampled schemas are inventoried in `atlas-inventory.md`, while source mappings and missing datasets remain open |
| Interaction | HTTP requests from the frontend; requirements do not call for real-time connections or notifications |
| Access | Public content reading; visitor authentication is outside the current scope |
| Links and media | Preserve/display available original citations and links; do not assume files are locally hosted or links work before verification |

## 2. Users and Permissions

Users are site visitors, including readers, researchers, students, academics, journalists, and people interested in Tunisia's political history. They all use the same public reading interface. The brief does not define user roles, accounts, or permissions, and this release will not include an administration interface. Data management and import are internal preparation/operational tasks, not public API features defined here.

## 3. System Boundaries and Layers

```text
┌─────────────────────────────────────────────────────┐
│ Browser: React + Vite                               │
│ Eight pages, RTL navigation, content and UI states  │
└──────────────────────────┬──────────────────────────┘
                           │ HTTP / JSON
┌──────────────────────────▼──────────────────────────┐
│ API: Node.js + Express                              │
│ routes → validation → content services → responses  │
└──────────────────────────┬──────────────────────────┘
                           │ Structured data access
┌──────────────────────────▼──────────────────────────┐
│ MongoDB Atlas                                       │
│ Content records after source and schema inventory   │
└─────────────────────────────────────────────────────┘

External resources: original links to materials/books/images when available.
They are not application-owned hosting or storage services unless confirmed
when records are inspected.
```

### 3.1 Layer Responsibilities

- **Frontend:** Present the eight pages, navigation, API-backed search/filtering, loading/error/empty states, keyboard support, RTL, and responsive layouts.
- **HTTP layer:** `/api/v1` routes, parse and validate parameters, apply pagination limits, and standardize success/error formats. Keep MongoDB query logic out of route definitions.
- **Content services:** Aggregate and read books and studies, media, quotations, testimonials, events, topics and achievements, and unified search. Keep content types and sources distinct.
- **Data access:** Adapters/repositories for each content type, mapped to real collections and fields after inspection. Do not approve an assumed final schema at this stage.
- **MongoDB Atlas:** Store for published records. Database connection details belong only in server environment variables.
- **Project sources:** Markdown and TXT files and CSVs in `ressources/` are input and audit sources. Their presence does not prove all content has been imported into MongoDB or that descriptive counts match the records.

## 4. Content Scope and Modules

As defined by `cahier_charge.md`, the required pages are: home `/`, biography and timeline `/biography`, books and library `/books`, media archive `/media`, ideas and quotations `/quotes`, testimonials `/testimonials`, positions and achievements `/positions`, and unified search `/search`.

| Content module | Basis in `ressources/` | Data boundary notes |
|---|---|---|
| Author's works | `كتب.md` | Separate from works and studies written by others |
| Studies about the subject | `ghannouchi_books_about_him_catalog.md` | Bibliographic category separate from the subject's own works |
| Historical audio/video archive | `الأرشيف الوثائقي الموسّع لمرئيات ومشاركات الأستاذ راشد الغنوشي (1981–2022).md` | Distinguish it from newer supporting or analytical material |
| Supporting media | `ghannouchi_supportive_videos_catalog.md` | Separate category from the historical archive |
| Quotations | `اقتباسات.md` | Preserve text and citations as supplied; derive display topics from the actual source |
| Testimonials | `قالو عنه.md` | Preserve attribution, text, and source without paraphrasing in a way that changes meaning |
| Biography and events | `الخط الزمني الموسّع لحياة راشد الغنوشي ومساره العام.md` | Six organizational phases are specified; event date/reference is optional according to source availability |
| Topics and positions | `مواضيع راشد الغنوشي ومواقفه.md` | Structurally separate from achievements and milestones |
| Achievements | `انجازات.txt` | Do not merge with positions in storage or presentation |
| Image index | `rached_ghannouchi_final_archive.csv` | Match image paths, descriptions, and links against actual files before display |

This list describes files observed in the current folder; it does not establish that import is complete or that fields are uniform. Do not add records or content fields absent from the sources. Possible display fields such as title, author, date, description, and link are optional according to availability.

## 5. Pages and User Flow

1. **Home:** Introduction and a suitable archival image, a selected quotation, selected/recent media, selected books and historical milestones, and navigation links. Each section is dynamic and uses available data; never present demo data as authentic.
2. **Biography `/biography`:** Biography and interactive timeline organized into the six specified phases: early life, foundation and early movement, imprisonment, exile in London, return and parliamentary leadership, opposition and trial. Show dates, images, and references when available.
3. **Books `/books`:** Separate the subject's works from books and studies about him; do not assume all records have every display field.
4. **Media `/media`:** Separate the historical archive from supporting media, with search, chronological sorting, and media-type filters when supported by the data. Show available source/date. Opening an external link does not mean the file is local.
5. **Quotations `/quotes`:** Browse topics and search text; support copy/share where the browser and data allow, with available attribution.
6. **Testimonials `/testimonials`:** Text, attribution, and source, with image/date/role when available and image use is permitted.
7. **Positions and achievements `/positions`:** Keep topics and positions separate from achievements and historical milestones in data and presentation.
8. **Search `/search`:** Search supported content types, show each result's type and route, and filter by type where the data allows.

General user flow: open home → choose a section or search → browse/filter/sort a list → open a record or external source. Navigation links connect the sections. The brief does not require a particular page sequence.

## 6. Data Flows and Operations

### Read a Section

The browser sends a list request with optional filter/sort/pagination parameters → Express validates the route and parameters → the module service requests records from its repository → MongoDB returns results → the server applies the public presentation shape and field/page limits → consistent JSON → the frontend displays results or an empty/error state.

### Unified Search

The frontend sends a search term, optional type, and page number → the server validates input → search is limited to requested content types supported by the actual data → each result carries a content type and identifier/navigation target → the frontend displays categorized results. Indexing and matching will be decided after data inspection; do not assume comprehensive text search unless records/indexes support it.

### Open an Item

The frontend requests record details when a detail route is available, then displays the data and reference or opens the available original link. The server does not proxy file downloads/playback without a demonstrated need. Mark missing or unverified links clearly and do not present them as valid.

### Prepare Content

Importing/synchronizing sources into MongoDB is a later implementation operation, not a public ingestion endpoint. It requires an inventory and comparison of duplicates, missing fields, and encoding. The sources themselves call for checking counts and the actual schema and prohibit inventing data.

## 7. Consistency and Non-Functional Constraints

- **Security:** Keep MongoDB secrets in the server environment; no secrets in the client or repository. Validate input, avoid sensitive details in errors, restrict CORS to approved deployment origins, and use HTTPS in production. Visitor authentication is outside the initial scope.
- **Performance:** Use pagination/progressive loading instead of retrieving large collections; optimize images and avoid repeated requests. Do not add a cache or another service without a demonstrated need.
- **Usability:** Arabic by default and RTL, responsive design, consistent navigation, clear loading/empty/error states, readable contrast, practical keyboard navigation, and alt text for meaningful images.
- **Maintainability:** Separate frontend views from data fetching, and separate routes from business logic and data access. Keep responses and errors consistent.
- **Content integrity:** Preserve attribution, date, and original link when available; do not invent content or display placeholders as authentic material; check links and usage rights before publication.
- **Technology:** React + Vite, Node.js + Express, MongoDB Atlas. Do not replace these with another backend framework or database.

## 8. Outside the Initial Scope

CMS/editorial dashboard, accounts/authentication/permissions, comments or forums, automated news publishing or news integrations, full translation, a standalone mobile app, visitor file uploads, and unspecified external integrations. A news/updates/solidarity section remains an open question because its data source and editorial workflow are undefined.

## 9. Open Questions Before Implementation Details Are Finalized

1. Is MongoDB Atlas available for inspection? What collections, fields, indexes, and actual record counts exist?
2. Have all files in `ressources/` been imported? What is the policy for IDs, deduplication, and mapping CSV records to images?
3. Which actual fields in each source support search, filtering, and sorting?
4. Which playback/download links and files work, and what are their usage rights?
5. Where will news come from, and will editorial management be added later?
6. What hosting, domain, and CORS origins are approved?
The current Phase 1 task list and this architecture follow the eight-page scope in cahier_charge.md. Future content API route-name differences remain recorded for alignment before those endpoints are built.

## 10. Approval of Later Phases

`architecture.md` is the Phase 1 reference for the API and subsequent plans. Public API representations and read parameters may be defined in Phase 2. Final MongoDB schemas, counts, indexes, and record fields remain undecided until the database and sources are inspected. Describing these items does not assume they already exist.
