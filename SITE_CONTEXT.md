# SITE_CONTEXT.md — Website Architecture, Pages & Shared Components

Audit of the running Rached Ghannouchi Archive application (`http://localhost:5173`), captured **2026-12-24**. No code was modified.
See `CURRENT_DESIGN.md` for the implemented design system and `ROUTES_AND_SCREENSHOTS.md` for the complete route → screenshot mapping.

---

## 1. Architecture & Tech Stack

| Layer | Detail |
|---|---|
| Frontend | React 18 (`^18.3.1`), Vite 5 (`^5.4.14`), `react-router-dom` 6 (`^6.30.1`), plain CSS (`frontend/src/styles.css`), no UI component library |
| Entry | `frontend/index.html` → `frontend/src/main.jsx` → `<App />` in `frontend/src/App.jsx` (2913 lines, single-file component tree) |
| Routing | `<BrowserRouter><Shell /></BrowserRouter>`; `Shell` holds `lang` state (`'ar'` default), computes `t = copy[lang]` from the inline bilingual `copy` object (`App.jsx:49-258`), syncs `documentElement.lang`, `dir`, and `document.title`, resets scroll on pathname change, and calls `prefetchAllArchiveData()` once on mount |
| Navigation config | `frontend/src/pages.js` — 9 entries `{ path, key, ar, en, navAr, navEn, icon, msIcon, endpoint/endpoints }` |
| API client | `frontend/src/api/client.js` — `VITE_API_BASE_URL` (default `http://localhost:3001/api/v1`), in-memory + `localStorage` cache (`rg_archive_v2:` prefix, 5-min TTL, stale-while-revalidate), in-flight dedupe, `resolveAssetUrl`, `prefetchAllArchiveData` |
| View adapter | `frontend/src/archive-view.js` — `adaptArchiveRecord` maps DB DTOs to localized card/dialog fields (`displayTitle`, `category`, `summary`, `meta`, `actions`, localized labels for 9 record types) |
| Static data | `approved_youtube_videos.json` (824 KB) mapped into `CURATED_YOUTUBE_RECORDS` for media; `ATLAS_ICONS` (8 Material Symbols) and `MEDIA_CATEGORY_OPTIONS` (6 categories) defined in `App.jsx` |
| Backend | Express (`backend/`, port 3001) + MongoDB; `/api/v1/health` returned `{"success":true,"data":{"status":"ok"},"error":null,"meta":null}` during audit |
| Language | Bilingual AR/EN with full `copy` dictionary; AR = RTL, EN = LTR (`.app-ar` / `.app-en` on root div) |
| Tests | `frontend/test/{accessibility,api-client,presentation,routes}.test.js` |

---

## 2. Global Shell (present on every route)

```
<div class="app app-{lang}">
  <a class="skip-link" href="#main-content">
  <Header>        → .site-header (sticky) + .mobile-drawer
  <main id="main-content" class="app-main">
    <Routes> ... page component ... </Routes>
  </main>
  <footer class="site-footer"> → .footer-brand + .footer-links (8 links)
</div>
```

- **Header** (`Header`, `App.jsx:264-341`): `.brand` (`✦` mark + title + subtitle), `.main-nav` with **7** links filtered from `pages.js` (`home`, `biography`, `books`, `media`, `positions`, `testimonials`, `achievements`), `.header-actions` = `/search` icon circle + `EN`/`AR` pill + mobile hamburger circle (`≤1120px`). `.mobile-drawer` contains **all 9** `pages.js` entries including `quotes` and `search`.
- **Footer** (`Shell`, `App.jsx:2888-2906`): `✦ <t.title> | <t.footerSub>` + direct links to the 8 primary pages (`quotes` included; `search` only in header/mobile drawer).
- **Breadcrumb / PageHero**: `.page-hero` + `.breadcrumb` on every inner listing/detail page (not on Home or NotFound).

---

## 3. Complete Route Inventory (12 explicit + wildcard)

| # | Route | Page component (`App.jsx`) | Main data / behavior | Screenshot |
|---|---|---|---|---|
| 1 | `/` | `Home` (1132) | `/homepage`, `/timeline`, `/books/authored`, `/books/about`, `/media`, `/quotes`, `/testimonials`, `/taxonomy`, `/gallery`, `/achievements`, `/articles`; hero, archive ribbon, 5s quote carousel, 8-axis atlas (4×2), books showcase, 6-era timeline, media+testimonials split, gallery strip | `screenshots/01-home.jpeg` (full page), `screenshots/18-home-viewport.jpeg` (above fold), `screenshots/19-home-english-ltr.jpeg` (EN/LTR toggle) |
| 2 | `/biography` | `BiographyPage` (1486) | `/timeline`; `PageHero`, era filter chips, vertical `.timeline-list` with `.timeline-entry` nodes and `Pager` | `screenshots/02-biography.jpeg` |
| 3 | `/books` | `BooksPage` (1556) | Tab `?tab=authored` (default) `/books/authored` → `BookMonographCard`; `?tab=articles` `/articles` → `ArticleCard` + `Pager`; `?tab=about` `/books/about` → `StudyAboutCard` | `screenshots/03-books.jpeg`, `screenshots/04-books-articles.jpeg`, `screenshots/05-books-about.jpeg` |
| 4 | `/books/:id` | `BookDetailPage` (2150) | `/books/authored/:id` or `/books/about/:id`; 320px cover box + detail body, download/source buttons, related articles & videos, citing reform topics, prev/next book nav | `screenshots/06-book-detail.jpeg` (`/books/book_by_001`) |
| 5 | `/articles/:id` | `ArticleReaderPage` (1726) | `/articles/:id`; breadcrumb → `/books?tab=articles`; 820px centered reader, meta bar (date, reading time), `.article-reader-content` paragraphs/headings/pullquotes, source footer, prev/next article, related articles | `screenshots/07-article-reader.jpeg` (`/articles/6a3c522042baa8ecff9b2ead`) |
| 6 | `/media` | `MediaPage` (1888) | Tab `?tab=video` (default) `/media` + `CURATED_YOUTUBE_RECORDS` → `RecordCard` with inline `ArchiveVideoPlayer`, category chips; `?tab=gallery` `/gallery` → `.gallery-preview-grid` + `PhotoLightbox` + `Pager` | `screenshots/08-media.jpeg`, `screenshots/09-media-gallery.jpeg` |
| 7 | `/quotes` | `QuotesPage` (2021) | `/quotes`; `QuoteCard` grid (copy / share / download canvas card), `Pager` | `screenshots/10-quotes.jpeg` |
| 8 | `/testimonials` | `TestimonialsPage` (2641) | `/testimonials`; `TestimonialCard` grid (2/3 cols) | `screenshots/11-testimonials.jpeg` |
| 9 | `/positions` | `PositionsPage` (2082) | `/positions` + `/taxonomy`; `PageHero`, topic-group filter chips, `RecordCard` grid, `Pager`; cards link to `/positions/:id` | `screenshots/12-positions.jpeg` |
| 10 | `/positions/:id` | `PositionArticlePage` (2321) | `/positions/:id`; `.article-layout` = 260px sticky `.article-toc` + `.article-body` (`.article-lead-card`, `.article-section-card`, `.article-quote-item`, `.article-list`, `.linked-resource-row`), related topics, prev/next topic | `screenshots/13-position-article.jpeg` (`/positions/topic_001`) |
| 11 | `/achievements` | `AchievementsPage` (2695) | `/achievements`; `AchievementCard` grid | `screenshots/14-achievements.jpeg` |
| 12 | `/search` | `SearchPage` (2742) | `searchArchive({ q, lang, page, limit: 24 })`; `.search-command` input + suggested-term chips (`الديمقراطية`, `الحريات العامة`, `التوافق`, `تشاتام هاوس`, `المرأة`, `دستور 2014`), `.result-count`, `RecordCard` grid, `Pager`, `ArchiveDetailsDialog` | `screenshots/15-search.jpeg` (idle), `screenshots/20-search-results.jpeg` (110 results for `الديمقراطية`); `screenshots/16-search-query-url.jpeg` is an idle-search duplicate — query state is internal, not read from `?q=` |
| * | `*` | `NotFound` (2833) | `.empty-state` with mono `404`, title, `.btn-gold` back home | `screenshots/17-not-found.jpeg` (`/does-not-exist`) |

**Query/tab state:** `BooksPage`, `MediaPage`, and `SearchPage` use `useSearchParams` for `?tab=`; `SearchPage` stores the submitted query in React state (`setQuery(value)` on form submit), so `/search?q=...` alone does not trigger a search.

---

## 4. Shared Components & Cross-Page Reuse

All components live inside `frontend/src/App.jsx` (no separate component directory).

### Global / shell-level (all routes)
| Component | Location | Used by |
|---|---|---|
| `MsIcon` | 260 | All components (Material Symbols Outlined wrapper) |
| `Header` | 264 | `Shell` → every route |
| Footer markup | `Shell` 2888 | every route |
| `copy` (AR/EN dictionary) | 49 | `Shell` and every page/component |
| `useCachedQuery` | 1091 | All data-driven pages (cache + abort + retry) |

### Shared across multiple pages
| Component | Location | Reused on |
|---|---|---|
| `PageHero` | 1466 | biography, books, media, quotes, positions, testimonials, achievements, search (8 pages) |
| `RemoteState` | 343 | home, biography, books (both tabs), article reader, media (both tabs), quotes, positions, book detail, position article, testimonials, achievements, search (12 uses) |
| `EmptyState` | 364 | biography, books (both tabs), media, quotes, positions, testimonials, achievements, search |
| `Pager` | 1075 | biography, books/articles, media (gallery + video), quotes, positions, search |
| `ArchiveDetailsDialog` | 600 | media, search, home (spotlight video) |
| `PhotoLightbox` | 507 | home (gallery strip), media (gallery tab) |
| `ArchiveVideoPlayer` | 558 | `ArchiveDetailsDialog` (compact + full), media/video records, home spotlight |
| `RecordCard` (polymorphic dispatcher) | 997 | media, positions, search → dispatches to `BookMonographCard`, `QuoteCard`, `TestimonialCard`, `AchievementCard`, `ArticleCard`, or generic archive card |
| `BookMonographCard` | 773 | home (books showcase), books (`authored` tab) |
| `ArticleCard` | 940 | home (articles tab of library), books (`articles` tab), article reader (related articles) |
| `QuoteCard` | 853 | quotes page, `RecordCard` |
| `TestimonialCard` | 982 | testimonials page, `RecordCard` |
| `AchievementCard` | 755 | achievements page, `RecordCard` |
| `StudyAboutCard` | 685 | books (`about` tab), `RecordCard`, book detail (about records) |
| `QuoteCarousel` | 437 | home only (5s auto-rotate, pause/play, prev/next, progress bar) |
| `downloadQuotationCard` | 374 | `QuoteCard` (1200×675 canvas PNG export) |
| `formatArabicDate` | 924 | article reader, book detail, position article, cards |

### Shared CSS primitives (`styles.css`)
`.shell-inner`, `.obsidian-grid-bg`, `.band` / `.band-charcoal` / `.band-void`, `.section-header`, `.section-kicker`, `.eyebrow-pill`, `.btn` / `.btn-gold` / `.btn-outline` / `.btn-sm`, `.chip-row` / `.chip`, `.page-hero` / `.breadcrumb`, `.page-toolbar`, `.page-content-band`, `.record-grid`, `.archive-card`, `.card-top-row` / `.card-footer-actions`, `.archive-meta`, `.inline-gold-link`, `.mono`, `.pager`, `.request-state`, `.empty-state`, `.skeleton-grid`, `.archive-dialog`, `.detail-dialog-shell`, `.dialog-close`, `.field-input` / `.field-select`, `.search-command`.

---

## 5. Page Composition Highlights

- **Home** (`App.jsx:1132-1464`): `.hero-section` (7fr/5fr copy + portrait frame + 4 metrics) → `.archive-ribbon` (6 count links) → `.quote-spotlight` (auto-rotating) → `.band-charcoal` Thought Atlas (8 `.atlas-tile`, 4×2) → `.band-void` Written Works (library tabs + 3-col `.books-showcase-grid`) → `.band-charcoal` Timeline (6 `.era-card` + 3-col showcase) → `.band-void` `.split-grid` (media feature + `.testimonial-spotlight-card`) → `.band-charcoal` Gallery strip (6 `.gallery-thumb`) → modals (`PhotoLightbox`, `ArchiveDetailsDialog`).
- **Biography**: `PageHero` + era chip filters + `.timeline-list` (`.timeline-entry` with gold dot rail) + `Pager`.
- **Books**: `PageHero` + 3 tab chips (authored / articles / about) + `page-toolbar` search/select + respective card grid + `Pager`.
- **Book detail**: breadcrumb hero + `.book-detail-grid` (`.book-detail-cover-box` + `.book-detail-body` with download/source actions, related articles, related videos, citing topics, prev/next).
- **Article reader**: centered 820px `.article-reader-wrap`, `.article-meta-bar`, `.article-reader-content` (`p`, `h2`, pullquote), source footer, `.article-nav-pair`, related articles.
- **Media**: `PageHero` + 2 tabs (video / gallery) + category chips + `.record-grid` of video `RecordCard`s (inline iframes + `.btn-download-book-secondary`-style source fallback) or `.gallery-preview-grid` + `PhotoLightbox`.
- **Quotes**: `PageHero` + `filter-bar` + `.record-grid` of `.quote-card` with copy/share/download actions + `Pager`.
- **Positions**: `PageHero` + taxonomy topic-group chips + `.record-grid.cols-2` of topic `RecordCard`s + `Pager`; each card links to a full `.article-layout` reading page with sticky TOC.
- **Achievements / Testimonials**: `PageHero` + simple `.record-grid` of single-statement cards.
- **Search**: `PageHero` + `.search-command` (input, submit `.btn-gold`, suggestion chips) + `.result-count` + `.record-grid` + `Pager` + `ArchiveDetailsDialog`.

---

## 6. Data & Asset Notes for Stitch Handoff

- API base: `http://localhost:3001/api/v1`; asset URLs resolved through `resolveAssetUrl` in `frontend/src/api/client.js` (relative asset paths from the API are turned into absolute URLs against `API_ORIGIN`).
- Live datasets observed: 87 articles, 95 positions, plus books, quotes, testimonials, timeline, achievements, gallery, media, and YouTube records.
- Portrait/cover/gallery imagery is served from the running API/data assets; screenshots in `screenshots/` show the real loaded images, not placeholders.
- Fonts load from Google Fonts CDN; no local font files.
