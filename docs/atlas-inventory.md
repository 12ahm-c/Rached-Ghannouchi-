# MongoDB Atlas Connection and Read-Only Inventory

**Database:** `ghannouchi`  
**Checked:** 2026-12-22  
**Method:** Authenticated ping, collection names, document counts, and one-record field/type inspection. Content values and private user data were not printed. No database records were written, imported, or modified. Credentials are not recorded here.

## Connection

- The API reads MongoDB server-side using `backend/.env`; no database URI is included in frontend settings.
- `npm.cmd run db:check` connects to `ghannouchi` and lists collection names without exposing records.
- Collection mappings in the API now use the current database schema rather than the prior database's collection names.
- The API performs read operations only. Configure a dedicated Atlas user with `read` on `ghannouchi` for `MONGODB_READ_URI`. Manual import tools use `MONGODB_WRITE_URI` and require a separate user with `readWrite` on `ghannouchi`.

## Public Archive Collections Observed

| Collection | Documents | Observed fields | API/UI mapping |
|---|---:|---|---|
| `topics_and_positions` | 95 | `topic_number`, `group`, `title`, `definition`, `position`, `sharia_grounding`, `historical_context`, `approved_books`, `key_concepts`, `refutations`, `consensus_national_aspect`, `impact_and_legacy`, `summary`, `full_text`, source metadata | `/positions`, homepage, search; approved public fields are retained. `group` supplies the category filter. |
| `books_by_ghannouchi` | 35 | `book_number`, `category`, `title`, `publication_year`, `publisher`, `pages_volumes`, `download_link`, `overview`, `full_text`, source metadata | `/books/authored`, homepage, search |
| `books_about_ghannouchi` | 24 | `book_number`, `category`, `title`, `original_title`, `author`, `publisher_year`, `language`, `summary`, `full_text`, source metadata | `/books/about`, search |
| `quotes` | 80 | `quote_number`, `group`, `title`, `quote_text`, `source_book`, `source_details`, `analysis`, `full_text`, source metadata | `/quotes`, homepage, search |
| `timeline` | 100 | `event_number`, `phase`, `date_year`, `details`, `full_text`, source metadata | `/timeline`, homepage, search |
| `achievements` | 33 | `achievement_number`, `title`, `description`, `full_text`, source metadata | Combined with timeline entries on `/timeline` and homepage |
| `testimonials` | 85 | `testimonial_number`, `person_name`, `role_title`, `testimonial_quote`, `full_text`, source metadata | `/testimonials`, search |
| `video_archive` | 47 | `video_number`, `section`, `title`, `date`, `occasion`, `location`, `url`, `summary`, `full_text`, source metadata | `/media`, homepage, search |
| `supportive_videos` | 54 | `video_number`, `category`, `title`, `description`, `url`, `full_text`, source metadata | Combined with video archive on `/media`, homepage, search |

The database has no separate `categories` or `tags` collections. Position category options are derived from distinct `group` values; the UI does not invent tag records. `users` exists but is private and is never exposed. Counts are a point-in-time observation.

## Verified API Counts

The expected route totals from the current database are 95 positions, 35 authored books, 24 books about Ghannouchi, 80 quotes, 133 timeline/achievement records, 85 testimonials, and 101 videos across both media collections. API list responses paginate records. Public DTOs use reviewed per-type field allowlists; MongoDB `_id` is represented as `id` and approved localized/nested values are serialized.

## Remaining Data Work

1. Reconcile source records and metadata with the supplied source files and confirm publication rights.
2. Review external video and download URLs before public release.
3. Verify browser interaction, performance, backups, and a read-only Atlas account before deployment.
