# Rached Ghannouchi — Frontend Implementation Plan

**Status:** Phase 4 plan  
**Sources of truth:** `cahier_charge.md`, `ressources/`, `architecture.md`, and `api-contract.md`.  
**Scope:** Public Arabic interface built with React + Vite and connected to a documented REST API. The current specification defines eight pages.

## 1. Goal and Boundaries

The interface lets visitors discover the archive, read materials, navigate between them, and search. It displays API data only and preserves text, attribution, and links as returned. It does not create replacement data to fill pages or add accounts, an admin panel, comments, file uploads, or a news portal.

At this stage, the project has no existing frontend application whose implementation details must be preserved. This plan therefore defines modules and responsibilities without assuming a state library, UI kit, routing library, or additional dependency. Implementation will use what is available/approved when work begins.

## 2. Page and Navigation Map

| Route | Page and goal | Data/endpoint |
|---|---|---|
| `/` | Home: brief introduction and sections for discovering available content | `GET /api/v1/homepage` |
| `/biography` | Biography and timeline across the phases supported by verified sources | `/api/v1/timeline` |
| `/books` | Index of the subject's works and studies about him, visibly separated | `/api/v1/books/authored` and `/api/v1/books/about` |
| `/media` | Historical archive and supporting media, with data-backed filtering/search | `/api/v1/media` |
| `/quotes` | Browse quotations by group/topic | `/api/v1/quotes` |
| `/testimonials` | Display testimonials with available attribution and source | `/api/v1/testimonials` |
| `/positions` | Browse positions and achievements with visible and semantic separation | `/api/v1/positions` |
| `/search` | Unified search with results tagged by content type | `/api/v1/search` |

Show links to all eight sections in consistent navigation. Mark the current page and keep home/search accessible at different screen sizes. Keep the list/grid card distinct from a reader-facing detail view. Open a record in an accessible modal using the already-loaded record; do not add an API route or expose internal IDs. Apply the same card/detail behavior in home sections, content pages, and search results.

## 3. Layout and Shared Components

- **Document shell:** `rtl` direction and Arabic default language at document level, correct semantic headings/elements, and focus order matching reading direction.
- **Header/navigation:** Site name/home link, section links, and search; a mobile menu that works with a keyboard.
- **Main/content container:** Comfortable text width, flexible list/card layouts, and a single column on narrow screens.
- **Source attribution:** A component that displays source, date, reference, and original link when available; hide absent fields rather than inventing replacement values.
- **External link:** Distinguish navigation to an external site from an internal route. Do not call a link playable or downloadable unless data/verification confirms it.
- **Image:** Use a path that exists and matches the record; provide descriptive alt text when a reliable description is available and a neutral fallback when absent. Do not use an unrelated portrait.
- **List controls:** Search/filter/sort/pagination using only options documented for each endpoint.
- **Async state:** Loading, error with retry option, empty result, and success. An empty state is not an error and must not be hidden with sample data.
- **Typography/content:** RTL for Arabic, with readable handling of links, dates, and Latin text.

Do not put API logic or content classification rules inside visual primitives. The adapter maps each record type to two explicit field sets: the specification's reader-facing card fields, then the relevant detail fields and actions when opened. Do not enumerate or recursively render DTO properties, database/collection identifiers, source filenames, null values, or arbitrary nested metadata. Full text may appear in a purpose-built reading view when it is substantive archive content; it must not appear as a generic field dump. External links are labeled unverified unless a verification flag is present.

## 4. Page Content and Source Mapping

### Home `/`

Read `GET /homepage`. Display an introduction, a suitable image if there is a matching image record, and the quotation, media, books, and milestones returned by the API. The frontend must not randomly select items and label them featured or create documentary text or images that do not exist. If a configured data source returns an empty section, show a clear empty message or omit a block that does not serve its purpose, according to the approved design. Show a service error when the data source is unavailable; do not misrepresent that as an empty archive.

### Biography and Timeline `/biography`

Consume `الخط الزمني الموسّع لحياة راشد الغنوشي ومساره العام.md` through `GET /timeline`. Cards show the supplied year/date, event title or brief source-backed excerpt, historical phase, short summary, and matching image when available. Details show the full narrative, linked positions, and related media only when present. Use only supported phases and do not imply day-level precision.

### Books `/books`

Consume `كتب.md` through `/books/authored` and `ghannouchi_books_about_him_catalog.md` through `/books/about`. Keep the two groups visibly separate. Authored-book cards show title, matched cover when supplied, category, publication year, and overview; details show author, page count, publisher/source reference, full overview, download link, and related topics when present. Study cards show title, author, study type/category, and year; details show publisher/institution, language, analytical focus, and reference link when present. Do not treat a PDF link as verified before it is checked.

### Media `/media`

Display two distinct categories: the historical archive from `الأرشيف الوثائقي الموسّع لمرئيات ومشاركات الأستاذ راشد الغنوشي (1981–2022).md` and supporting media from `ghannouchi_supportive_videos_catalog.md`. Historical cards show title, archive category, event date, location, and matched thumbnail when present; details add outlet/channel, media format, description, a supported player or source link, and linked topics. Supporting-media cards show title, content type, speakers, and direct access link; details add description, event date, platform, and player/link when present. Do not assume media is a local file or embed an unsupported source.

### Quotations `/quotes`

Display text from `اقتباسات.md` and its actual topic groups through `GET /quotes`. Cards show quotation, theme, and source book. Details include full context, year and page when present, plus working copy, share, and designed-card download actions. Preserve the quotation and citation without edits that change meaning, and report the actual outcome of browser actions.

### Testimonials `/testimonials`

Display `قالو عنه.md` as cards with contributor name, role/title, matched portrait when supplied, and a short excerpt. Details show the full testimonial, category, citation source, and related themes when present. Do not rewrite a testimonial or assign authorship when attribution is missing.

### Positions and Achievements `/positions`

Consume `مواضيع راشد الغنوشي ومواقفه.md` and `انجازات.txt` through `GET /positions` in clearly labeled sections or tabs. Topic cards show title, main group, and short definition. Topic details select the definition, position, related books/writings/lectures/testimonials, debates, historical context, key quotes, and evolution summary when those source fields exist. Achievement cards show title, category, and year; details show impact, partners, and reference documents when present. Keep topics separate from achievements in browsing and search; never invent a relation or category.

### Search `/search`

Send a required search term and optional type filter to the API. Cover content types returned by the server: authored books, studies about him, historical and supporting media, quotations, testimonials, events, positions, and achievements. Each result shows its content type, reader-facing card fields, and an action to open the same type-specific detail view. Do not show news or fabricated results.

## 5. API Integration and Data Fetching

- Send all HTTP requests through one API client module using an environment-specific backend base URL; do not put secrets in `VITE_*` settings.
- The adapter handles the `{ success, data, error, meta }` envelope. Keep errors visible as interface errors; do not turn `success:false` into empty results.
- Each page follows documented parameters only: `page`, `limit`, `q`, `type`, `phase`, `theme`, `category`, `sort`, and `order`, according to its route. Do not send DB field names or undocumented filter values.
- Syncing the query string with search/filter/list pagination is recommended to support copying links and returning, provided it does not add an incompatible route or query contract.
- Debounce or otherwise limit repeated requests while typing without harming responsiveness; cancel the previous request when the query changes if the fetch layer supports cancellation.
- Do not add another client cache before there is a need. Avoid unnecessary refetching on navigation as the current React approach permits.
- For 400, show suitable input guidance; for 404, indicate that the record was not found; for 500, show a generic message and retry option. Do not expose server or database details.
- Book and media links open an external destination when available; show no dead button when absent. Indicate unverified link status when that information is available.
- No authentication or permission UI or upload form is in scope.

## 6. Search, Filtering, and Sorting

- **Books:** Separate `authored` and `about`, support text search, and sort by title/date when data supports it.
- **Media:** Separate `historical` and `supportive`; offer `mediaType` only with values from actual data; support search and title/date sorting when available.
- **Quotations:** Text search and `theme` filter from groups actually present in the source.
- **Timeline:** Filter by one of the six phases and sort chronologically according to the contract; do not make imprecise dates appear to be full dates.
- **Positions/achievements:** Offer search and categories when their fields exist; do not generate new categories in the frontend.
- **Unified search:** Type filter follows the API enum, with pagination from `meta`. Do not implement matching or result aggregation in the client instead of the API.

Show an empty state that reflects the user's parameters and provides a way to clear filters. If the API rejects an invalid value, show the contracted error and restore a valid parameter choice when needed.

## 7. State and Interaction

The initial scope does not require a specific centralized state-management system. Keep page state local where practical: query, filters, current page, and API request result. Multiple pages share the API client, DTO interfaces, and loading/error states, not duplicated business logic.

Allowed interactions: navigation, search, filter/sort/pagination, opening a record/link, and copying/sharing a quotation when supported. There are no create/update/delete operations or session management.

## 8. Responsive Design and Accessibility

- Arabic RTL by default on phone, tablet, and desktop; do not make URLs or Latin content difficult to read.
- Keyboard-operable navigation and controls, visible focus indicator, clear input labels, and semantic HTML elements.
- Readable text/background contrast; do not rely on color alone to communicate link, error, or category states.
- Long text (testimonials/quotations/descriptions) remains readable and is not clipped without a way to access the rest.
- Meaningful images have suitable alt text; decorative images are treated as decorative. Do not show an unrelated thumbnail if an image fails to load.
- Loading, empty, and error states are distinct and clear; pages remain understandable when an image, date, or description is missing.
- External links have clear labels and destinations; navigation does not rely on hover alone.

## 9. Implementation Plan

### Phase A — Frontend Structure and Data Contract

Set up the shell, RTL, navigation, and eight routes; define DTO types matching `api-contract.md`; and create a central API client. Do not create demo content and present it as real. Test responses may be used only when clearly labeled and excluded from published builds.

### Phase B — Shared Elements and Page States

Implement header/navigation, general content list/card, source attribution, image fallback, link state, pagination/search controls, and loading/error/empty states. Confirm all controls actually work.

### Phase C — Reading Pages

Implement books, media, quotations, testimonials, biography, and positions/achievements, each with its endpoint and source. Check that separate sections remain separate and unavailable fields do not create misleading labels.

### Phase D — Home and Unified Search

Display available `/homepage` sections, then add search, type filter, results, and pagination. Link search results to the correct content route and clearly show each type.

### Phase E — Accessibility, Responsive Review, and Handoff

Review keyboard support, focus, contrast, RTL, phone/tablet/desktop sizes, and API states. Verify actual links and images with the data team. Do not present placeholder content or an unverified link as valid.

## 10. Frontend Acceptance Criteria

- All eight routes match `cahier_charge.md` and are clearly reachable through navigation.
- Each section uses its agreed endpoint and never reads the database directly.
- Every archive type has a concise specification-backed card and a distinct detail view with the relevant available fields; the behavior works in home sections, content lists, and search results without a detail API route.
- Archive records never render as database tables or recursive field listings; filters use source-backed categories without exposing taxonomy records as content.
- Asynchronous screens include loading, error, and empty-result states.
- Works authored by Rached Ghannouchi are separate from books about him; historical media is separate from supporting media; positions are separate from achievements.
- Attribution, references, and dates appear when available; original content is not rewritten.
- RTL, responsive layout, keyboard navigation, contrast, and alt text are implemented.
- No decorative-only buttons, invented links/images, or sample data presented as real.
- No login, administration, upload, or news interface is included in the current scope.

## 11. Assumptions and Open Questions

1. The API contract describes endpoints, but actual field shape and detail-record availability await a MongoDB and data inventory. The final adapter structure follows that inventory.
2. Home page criteria for “featured” quotations/books/media are undefined; display only what the API returns and do not invent editorial ordering.
3. `mediaType` and category values in each source need inspection before final filter lists are shown.
4. Playback/download link status and image rights are not established; a source link does not guarantee playback is possible.
5. There are no current specifications for a news source or editorial dashboard.
Align future content endpoint names in cahier_charge.md with api-contract.md before implementing content routes; the eight page routes are confirmed.
