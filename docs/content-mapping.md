# Content Source-to-API Mapping

**Status:** Proposed mapping from local sources; no Atlas collection mapping is verified.  
**Inputs:** `docs/cahier_charge.md` §§2–6, `docs/content-inventory.md`, and source files in `ressources/`.  
**Rule:** Candidate fields below are emitted only when present and attributable in the source. The JSON examples in the brief are proposals, not evidence that matching Atlas records exist.

## Mapping Matrix

| Content/API type | Source | Source evidence to inspect | Candidate public fields | Current limitation |
|---|---|---|---|---|
| Authored book — `/books/authored` | `ressources/كتب.md` | Numbered book heading and following metadata/summary/link lines | `id`, `type`, `titleAr`, `author`, `category`, `publicationYear`, `pages`, `publisher`, `summaryAr`, `coverImage`, `downloadUrl`, `source` | Inventory detects 35 numbered headings; each optional field and link rights still require record-level review. |
| Book about Ghannouchi — `/books/about` | `ressources/ghannouchi_books_about_him_catalog.md` | Numbered title heading and following author/publication/analysis metadata | `id`, `type`, `title`, `author`, `academicDegree`, `publicationYear`, `publisher`, `analysisFocus`, `language`, `source` | 24 headings match the current pattern; inventory does not establish a complete record count or uniform fields. |
| Historical media — `/media` | `ressources/الأرشيف الوثائقي الموسّع لمرئيات ومشاركات الأستاذ راشد الغنوشي (1981–2022).md` | Embedded numbered CSV-style rows and source-specific fields | `id`, `type`, `titleAr`, `date`/`year`, `mediaType`, `outlet`, `location`, `url`, `description`, `source` | 115 CSV-style rows are detected; delimiter/field semantics, uniqueness, and link availability need manual validation. |
| Supportive media — `/media` | `ressources/ghannouchi_supportive_videos_catalog.md` | Section heading and numbered item block, including any source link | `id`, `type`, `titleAr`, `mediaType`, `date`/`year`, `category`, `url`, `source` | 54 item headings and 52 URL strings are detected; two items may have no URL or a different format. No link has been checked for playback or rights. |
| Quotation — `/quotes` | `ressources/اقتباسات.md` | Quotation heading/body, theme section, source-book/page lines | `id`, `type`, `themeCategory`, `quoteAr`, `sourceBook`, `pageNumber`, `source` | 80 numbered quote headings match the script pattern. Do not translate or edit source text as part of mapping. |
| Testimonial — `/testimonials` | `ressources/قالو عنه.md` | Contributor heading, title/role line, quotation block | `id`, `type`, `contributorName`, `contributorTitle`, `quoteAr`, `quoteEn`, `contributorImage`, `source` | 85 numbered headings match; image, English translation, and role are optional and need evidence per item. |
| Position/topic — `/positions` | `ressources/مواضيع راشد الغنوشي ومواقفه.md` | Topic heading and its labeled knowledge fields, citations, and related books | `id`, `type`, topic/title, position, supporting source fields present in the source | The introduction claims 98 topics, but 95 headings match the current pattern. Do not publish a count or assume all ten fields are populated until reconciled. |
| Achievement — `/positions` | `ressources/انجازات.txt` | Numbered source paragraphs | `id`, `type`, text/title, source | 33 numbered paragraphs are a structural signal only. The brief combines positions and achievements at this endpoint; preserve an explicit type in output. |
| Timeline event — `/timeline` | `ressources/الخط الزمني الموسّع لحياة راشد الغنوشي ومساره العام.md` | Date-range section and event paragraphs beneath it | `id`, `type`, `date` as supplied, `phase` only when source-supported, `titleAr`, `descriptionAr`, `source` | 22 section headings are not a count of events. Do not convert year/range text into an exact date. |
| Image metadata — page DTOs as applicable | `ressources/rached_ghannouchi_final_archive.csv` plus `ressources/ghannouchi_all_images/` | CSV filename/path, direct/page URL, description, date, dimensions, platform | `image.url`, `image.alt`, `image.verified`, `source.url`, `date` when verified | 77 rows and 77 local files match by filename. CSV source/rights labels and remote URLs are not independently verified; set `image.verified` only after path and usage review. |

## Identity and Provenance Rules

1. Do not expose MongoDB `_id` or use an assumed database ID as the public API ID.
2. Prefer an explicit stable source identifier where the source has one. For records without one, maintain a persistent import mapping from source file and reviewed record locator to an opaque generated ID; do not regenerate IDs from array position on every import.
3. Preserve original source file, source locator, original text, original date representation, attribution, and URL internally so every DTO can be traced back.
4. Missing values remain absent. Do not fill missing authors, exact dates, categories, summaries, translations, images, or URLs.
5. A source URL is not `verified: true` until a separate check and rights review have been recorded.
6. Duplicate resolution requires human review where records differ in text, attribution, date, or URL. Keep a merge/audit record; do not silently discard variants.

## Atlas Mapping Status

Atlas has not been inspected because authorized non-production access is unavailable. The collection proposals in `docs/cahier_charge.md` (`books_authored`, `books_about`, `timeline_events`, `media_archive`, `quotes`, and `testimonials`) are not confirmed deployed collections. The brief does not give a concrete collection schema for positions/achievements or a normalized representation for all 11 claimed datasets.

No importer or public repository should write records based on this proposal until Atlas is inspected, the field mapping is reviewed, and an isolated import preview is approved. Current API runtime reports `503 DATA_SOURCE_UNAVAILABLE` rather than presenting fixtures or local markdown as a published archive.
