# Routes & Screenshots — Actual Running Application

All screenshots were captured from the live app at `http://localhost:5173` (API `http://localhost:3001/api/v1`) using the in-app browser on 2026-12-24. They are JPEGs in `screenshots/`. No imagined/mock designs were used.

## Explicit React Router routes (12) + wildcard

| # | Route | Page / state | Screenshot file |
|---|---|---|---|
| 1 | `/` | Home — full page | `screenshots/01-home.jpeg` |
| 1a | `/` | Home — above-the-fold viewport | `screenshots/18-home-viewport.jpeg` |
| 1b | `/` (EN) | Home after `EN` toggle (`dir="ltr"`) | `screenshots/19-home-english-ltr.jpeg` |
| 2 | `/biography` | Biography & timeline | `screenshots/02-biography.jpeg` |
| 3 | `/books` | Written Works — Authored Books tab (default) | `screenshots/03-books.jpeg` |
| 3a | `/books?tab=articles` | Written Works — Articles tab | `screenshots/04-books-articles.jpeg` |
| 3b | `/books?tab=about` | Written Works — Studies About Him tab | `screenshots/05-books-about.jpeg` |
| 4 | `/books/:id` | Book detail — `/books/book_by_001` | `screenshots/06-book-detail.jpeg` |
| 5 | `/articles/:id` | Article reader — `/articles/6a3c522042baa8ecff9b2ead` | `screenshots/07-article-reader.jpeg` |
| 6 | `/media` | Media Archive — Video tab (default) | `screenshots/08-media.jpeg` |
| 6a | `/media?tab=gallery` | Media Archive — Photo Gallery tab | `screenshots/09-media-gallery.jpeg` |
| 7 | `/quotes` | Quotes & Ideas | `screenshots/10-quotes.jpeg` |
| 8 | `/testimonials` | Testimonials | `screenshots/11-testimonials.jpeg` |
| 9 | `/positions` | Reform Project listing | `screenshots/12-positions.jpeg` |
| 10 | `/positions/:id` | Reform Project article — `/positions/topic_001` (sticky TOC) | `screenshots/13-position-article.jpeg` |
| 11 | `/achievements` | Achievements | `screenshots/14-achievements.jpeg` |
| 12 | `/search` | Search — idle state | `screenshots/15-search.jpeg` |
| 12a | `/search` | Search — submitted query `الديمقراطية` (110 results) | `screenshots/20-search-results.jpeg` |
| * | `*` | Not Found — `/does-not-exist` | `screenshots/17-not-found.jpeg` |

## Notes
- `screenshots/16-search-query-url.jpeg` is an **idle-search duplicate** of `15-search.jpeg`: `SearchPage` reads the query from form-submitted React state, not from `?q=`, so visiting `/search?q=...` does not execute a search. Use `20-search-results.jpeg` for actual submitted search results.
- Screenshots are viewport captures (except `01-home.jpeg`, which is a full-page capture of the homepage).
- `01-home.jpeg` was captured at a wider viewport than `18-home-viewport.jpeg`; use `18-home-viewport.jpeg` for the default above-the-fold composition and `01-home.jpeg` for the full vertical section sequence.
