# CURRENT_DESIGN.md — Current Implemented Design System

Current design tokens and page treatments for the Rached Ghannouchi frontend, updated **2026-12-25** to align 100% with `stitch_homepage_redesign_and_code/code.html` and `screen.png`.

Source of truth:
- `stitch_homepage_redesign_and_code/code.html` & `screen.png` (visual identity reference)
- `frontend/index.html` (Google Fonts & `theme-color`)
- `frontend/src/styles.css` (base tokens & Stitch semantic mappings)
- `frontend/src/styles-editorial.css`, `frontend/src/styles-structure.css`, `frontend/src/styles-identity.css` (layout & editorial layers, migrated to Stitch palette)
- `frontend/src/styles-final.css` (loaded last — enforces exact Stitch palette, typography, and rhythm across homepage, header, footer, modals, and all inner pages)

> **Name:** Midnight, Mist, Ice & Gold Editorial Identity. Replaces all earlier ink-green/ivory/copper and obsidian/gold palettes across every route, component, modal, canvas quote card, and stylesheet.

---

## 1. Exact Stitch Color Tokens (`:root`, `frontend/src/styles.css`)

| Token | Hex | Role / Usage |
|---|---|---|
| `--abyss` | `#06131A` | Deepest dark ground (hero top, axes section, video bio, media room, footer) |
| `--midnight` | `#091B24` | Primary dark surface (sticky header, timeline, active light-mode pills/buttons) |
| `--midnight-glow` | `#163B4B` | Atmospheric hero radial glow & dark gradient accent |
| `--midnight-card` | `#0F2733` | Dark architectural cards (8 axes, timeline eras, metrics, media cards) |
| `--midnight-border` | `#1E4152` | Hairline borders on dark surfaces |
| `--mist` | `#C8DCE4` | Secondary readable copy on dark surfaces |
| `--mist-glow` | `#A8C6D4` | Soft mission band top glow tint |
| `--mist-light` | `#EBF3F6` | Pillar ribbon background, book shelf panel, subtle light pills |
| `--ice` | `#88B7CA` | Interactive accent on dark surfaces, active nav underline, kickers, counts |
| `--ice-soft` | `#D8EAF1` | Soft badge & pill text on dark surfaces |
| `--stitch-gold` | `#D1AE6C` | Ceremonial gold accent on dark surfaces (dates, dots, badges, quote bars) |
| `--stitch-gold-dark` | `#7C5E28` | High-contrast gold accent on light surfaces |
| `--surface` | `#F7FAFB` | Light curved-top section & inner-page workspace background |
| `--surface-card` | `#FFFFFF` | Light card background & primary light CTA buttons on dark |
| `--ink` | `#0B1921` | Primary heading & body text on light surfaces |
| `--ink-muted` | `#495D68` | Secondary metadata & descriptions on light surfaces |
| `--rule` | `#D6E2E8` | Crisp dividers & card borders on light surfaces |

Light-mode semantic aliases (`--void: #F7FAFB`, `--charcoal: #FFFFFF`, `--slate-card: #EBF3F6`, `--gold: #7C5E28`, `--ivory: #0B1921`, `--silver: #495D68`, `--hairline: #D6E2E8`) and dark-mode overrides (`--void: #06131A`, `--charcoal: #091B24`, `--slate-card: #0F2733`, `--gold: #D1AE6C`, `--ivory: #EBF3F6`, `--silver: #C8DCE4`, `--hairline: #1E4152`) are all defined in `frontend/src/styles.css`.

---

## 2. Typography (`frontend/index.html`)

- **Display (`--font-display`)**: `'Cairo', 'IBM Plex Sans Arabic', sans-serif` (weights `600;700;800;900`) — headings, brand mark, nav emphasis, metric numerals
- **Quotes (`--font-editorial`)**: `'Amiri', 'IBM Plex Sans Arabic', Georgia, serif` (weights `400;700`, italic `400`) — blockquotes, testimonials, pullquotes, canvas quote cards
- **Body (`--font-body`)**: `'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif` (weights `400;500;600;700`) — UI copy, summaries, metadata
- **Mono (`--font-mono`)**: `'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace` (weights `400;500`)
- **Icons**: `Material Symbols Outlined`

---

## 3. Structural Rhythm & Surfaces

- **Header**: Sticky translucent midnight bar (`rgba(9, 27, 36, 0.95)` + `backdrop-filter: blur(12px)`), `1px` `rgba(30, 65, 82, 0.7)` bottom border, white brand mark, `#88B7CA` active link underline, pill/circle controls.
- **Homepage Band Alternation**:
  1. Hero (`#06131A` → `#091B24` → `#163B4B` glow, `rounded-t-3xl` portrait frame, white primary pill + midnight outlined pill)
  2. Horizontal Pillar Ribbon (`#EBF3F6` mist-light, `#0B1921` bold links)
  3. Mission Statement & 5 Archival Metrics (`#A8C6D4` soft glow into `#091B24`, 5 `#0F2733` metric cards)
  4. `01 • المشروع الفكري` (`#06131A` abyss, 4×2 `#0F2733` cards with `#1E4152` border & `#D1AE6C` gold icons)
  5. `02 • مؤلفات الشيخ` (curved top `border-radius: 24px 24px 0 0`, `#F7FAFB` light surface, pill tabs, featured white monograph card + 6-book vertical shelf)
  6. `03 • الخط الزمني الموسع` (`#091B24` midnight, 3×2 `#0F2733` era cards with `#D1AE6C` date ranges)
  7. `04 • سيرته بلسانه` (`#06131A` abyss, 7/5 video frame + white circular play button + editorial context)
  8. `05 • قالوا عنه` & `06 • صور من المسيرة` (curved top `#F7FAFB` light surface, white quote card + clean gallery grid)
  9. Footer (`#06131A` abyss, `#1E4152` top border)
- **Inner Pages**: Midnight masthead (`#06131A` → `#091B24` → `#163B4B`) → `#F7FAFB` light workspace (`#FFFFFF` rounded-2xl cards, `#D6E2E8` borders, `#091B24` active chips, `#7C5E28`/`#D1AE6C` gold accents), with `/media` using the deep `#06131A` abyss screening room and full dark-mode parity via `:root[data-theme='dark']`.
- **Quote Card PNG Export (`downloadQuotationCard` in `App.jsx`)**: `#06131A` abyss backdrop, `#0F2733` card frame, `#1E4152` border, `#D1AE6C` top accent & header, `#FFFFFF` `Amiri` quote text, `#88B7CA` metadata.
