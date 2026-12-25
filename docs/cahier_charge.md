# Technical & Functional Specifications (Cahier des Charges)
## Rached Ghannouchi Official Bio-Encyclopedic & Archival Web Platform

**Document Version:** 2.0  
**Language of Document:** English  
**Primary Platform Language:** Arabic (RTL) with Multilingual Architecture (English Support)  
**Frontend Stack:** React + Vite  
**Backend Stack:** Node.js (Express.js REST API)  
**Database Infrastructure:** MongoDB Atlas (connection secret intentionally omitted; configure only through an authorized server-side environment)  
**Archival Assets Location:** `resources/images/`  

---

## 1. Project Purpose & Strategic Vision

### 1.1 Objective
The primary objective of this project is to construct a comprehensive, authoritative, bio-encyclopedic, and archival web platform dedicated to **Rached Ghannouchi**—one of the contemporary Islamic world's most prominent political thinkers, philosophers of democratic transition, and leaders of the Ennahda movement in Tunisia.

The platform serves as a centralized digital repository and interactive portal to systematically document, organize, and present his lifetime intellectual output, political philosophy, public speeches, historical media archive, bibliographic works, global endorsements, and chronological trajectory.

### 1.2 Design Inspiration & Architectural Baseline
The UI/UX architecture and page organization draw direct inspiration from the official digital platform of scholar **Ahmad Al-Sayed** (`https://ahmadalsayed.net/en`). Following that baseline, this platform adopts a clean, academic, highly structured, and content-centric presentation. It elevates the user experience by pairing modern web standards with deep search capabilities across heterogeneous archival content.

### 1.3 Core Principles
- **Absolute Grounding**: Every document, video, quote, and milestone presented on the platform originates directly from verified primary and secondary archival datasets.
- **Academic Rigor**: Content is classified according to thematic taxonomies, historical timelines, and exact bibliographic metadata.
- **RTL-First Multilingual Design**: The interface offers native Right-To-Left (RTL) Arabic styling, paired with an extensible English translation layer.
- **High-Performance Search & Exploration**: Seamless cross-filtering across books, media, quotations, and historical testimonials.

---

## 2. Platform Architecture & Data Sources Integration

### 2.1 Technology Stack

| Layer | Technology / Specification | Role & Responsibilities |
| :--- | :--- | :--- |
| **Frontend UI** | React 18 + Vite | High-performance single-page application (SPA), responsive layout, RTL support, client-side routing. |
| **Backend API** | Node.js + Express.js | Secure REST API provider, data mapping, MongoDB connection management, query execution. |
| **Database** | MongoDB Atlas | Cloud-hosted document database storing structured JSON/BSON collections for all 11 archival datasets. |
| **Media Assets** | File Storage (`resources/images/`) | Static asset hosting for high-resolution archival images, book covers, and historical photos. |
| **Database URI** | Intentionally omitted | Use only an authorized server-side environment value; rotate any previously exposed credential. |

### 2.2 Ingested Dataset Inventory

The system aggregates and indexes 11 distinct archival datasets uploaded into MongoDB Atlas:

1. **Authored Bibliography Catalog (`كتب.md`)**: Index of 35 books authored by Rached Ghannouchi spanning political philosophy, Islamic civilization, human rights, and women's rights.
2. **Third-Party Academic Literature Catalog (`ghannouchi_books_about_him_catalog.md`)**: Comprehensive bibliography of books, dissertations, and academic studies written about Ghannouchi by international scholars.
3. **Documentary Media Archive (1981–2022) (`الأرشيف الوثائقي الموسّع.md`)**: 115 cataloged multimedia entries spanning TV interviews, radio broadcasts, university lectures, public rallies, and official press statements.
4. **Supportive Media & Podcasts Catalog (`ghannouchi_supportive_videos_catalog.md`)**: 54 multimedia items featuring international solidarity symposia, academic tributes, documentary films, and supportive podcasts.
5. **Quotations & Reformist Philosophy Index (`اقتباسات.md`)**: Extensively cataloged quotation repository organized into 8 core thematic groups.
6. **Global Testimonials Catalog ("قالوا عنه") (`قالو عنه.md`)**: 85 documented first-person testimonials from world leaders, Islamic scholars, human rights advocates, and political scientists.
7. **Thematic Positions & Ideological Map (`مواضيع راشد الغنوشي ومواقفه.md`)**: 98 detailed thematic sub-topics categorized into 8 major thematic categories detailing his stance on democracy, secularism, consensus, and governance.
8. **Extended Chronological Timeline (`الخط الزمني الموسّع.md`)**: Comprehensive timeline tracking his life from 1941 through educational phases, clandestine leadership, exile, parliamentary leadership, and opposition.
9. **Key Achievements & Milestones (`انجازات.txt`)**: Documentation of key legislative, theoretical, and constitutional achievements in Tunisian political history.
10. **Structured Final Archive Dataset (`rached_ghannouchi_final_archive.csv`)**: Relational database records providing standardized metadata tags for cross-linking datasets.
11. **Project Specification Baseline (`cahier_charge.md`)**: Architectural blueprint and structural specification guide.

---

## 3. Comprehensive Application Structure & Page Sitemap

Inspired by Ahmad Al-Sayed’s website structure and expanded to support Ghannouchi’s extensive archive, the web application consists of eight primary navigation sections:

```text
[Home] ──► [Biography & Timeline] ──► [Bibliography & Books] ──► [Media Archive]
  │
  ├──► [Thought Atlas & Quotes] ──► [Testimonials ("What They Said")]
  │
  └──► [Political Positions & Achievements] ──► [Global Solidarity & Search]
```

### 3.1 Page 1: Homepage (`/`)
The front entry portal designed for maximum visual impact, quick navigation, and immediate access to primary content streams.
- **Hero Banner**: Features an archival portrait from `resources/images/`, concise introductory bio, and primary Call to Action (CTA) buttons.
- **Featured Quotes Carousel**: Rotating highlights from the 8 thematic quotation categories.
- **Latest Media & Speeches**: Quick grid displaying recent entries from the 115 media archive items and 54 supportive videos.
- **Key Milestones Summary**: Interactive summary of major historical turning points.
- **Bibliographic Highlights**: Quick view of foundational books (e.g., *Public Freedoms in the Islamic State*).

### 3.2 Page 2: Extended Biography & Interactive Timeline (`/biography`)
A dedicated historical portal mapping his life trajectory from 1941 to the present.
- **Biographical Overview**: Analytical prose tracing his early upbringing in El Hamma, studies in Damascus and Paris, foundation of Islamic Movement in Tunisia, exile in London, post-2011 revolution return, speaker of parliament tenure, and subsequent trials.
- **Interactive Chronological Timeline**: Filterable visual timeline categorized by historical era:
  - *Phase 1 (1941–1968)*: Early life, traditional education, and Arab nationalist/existentialist intellectual queries.
  - *Phase 2 (1969–1981)*: Return to Tunisia, founding of the Islamic Tendency Movement (MTI), and early trials.
  - *Phase 3 (1981–1989)*: Prison years, clandestine organization, and confrontation with Bourguiba’s regime.
  - *Phase 4 (1989–2011)*: Prolonged two-decade European exile in London, intellectual maturation, and international publishing.
  - *Phase 5 (2011–2021)*: Post-revolution return, Ennahda party governance, constitutional consensus, and parliamentary presidency.
  - *Phase 6 (2021–Present)*: Political opposition, institutional crisis, arrest, and defense of democratic legitimacy.

### 3.3 Page 3: Library & Bibliography (`/books`)
A dual-catalog digital library managing both primary works and third-party scholarly literature.
- **Tab A — Authored Works (35 Books)**:
  - Categorized under 5 thematic domains: Political Philosophy & State, History of Tunisian Islamic Movement, Islamic Civilization & Reform, Human Rights & Freedoms, and Social/Family Issues.
  - Each book entry presents: Title, publication year, publisher, page count, abstract, archival location, and direct PDF download links.
- **Tab B — Literature About Him (Academic Catalog)**:
  - Structured bibliographic database of international doctoral dissertations, monographs, and scholarly evaluations analyzing his contribution to democratic Islam.

### 3.4 Page 4: Media Archive & Audio-Visual Library (`/media`)
A robust multi-tab audio-visual repository hosting 169 total multimedia items.
- **Section 1 — Historical Media Archive (115 Items, 1981–2022)**:
  - Filterable by 5 archival formats: Television Interviews, Regional Radio Broadcasts, University Lectures, Grassroots Rallies, and Official Press Conferences.
  - Embedded player, transcript summary, date, media outlet, and primary topic tags.
- **Section 2 — Supportive Videos & Podcasts Catalog (54 Items)**:
  - Dedicated repository of international solidarity symposia, biographical documentaries, expert podcasts, and scholarly tributes.

### 3.5 Page 5: Thought Atlas & Quotations Repository (`/quotes`)
An interactive engine displaying his reformist political philosophy across 8 core thematic groups:
1. *Islamic Renewal & Ijtihad*: Reconciling revelation with contemporary socio-political realities.
2. *Democracy & Civic Statehood*: Theoretical framing of democracy as an Islamic imperative.
3. *Human Rights & Public Freedoms*: Freedom of conscience, expression, and political participation.
4. *National Consensus & Coexistence*: The Tunisian model of cross-ideological compromise.
5. *Social Justice & Economic Reform*: Equity, poverty alleviation, and ethical economics.
6. *Women's Rights & Family*: Gender equality in political participation and civic life.
7. *State & Religion Separation*: Disentangling political party management from religious preaching.
8. *Global Relations & Civilizational Dialogue*: Non-violent engagement between Islam and the West.
- **Features**: Copy-to-clipboard, shareable quotation cards, source book cross-linking.

### 3.6 Page 6: Testimonials ("What They Said About Him") (`/testimonials`)
An encyclopedia of global acclaim cataloging 85 first-person endorsements from international scholars, politicians, and human rights figures.
- **Filter Parameters**: By contributor background (Western Political Scientists, Middle Eastern Scholars, Human Rights Organizations, Tunisian Figures).
- **Presentation**: Rich testimonial cards featuring contributor biography, direct quote, publication context, and archival source reference.

### 3.7 Page 7: Political Positions & Key Achievements (`/positions`)
An deep-dive analytical index covering 98 specific political subjects and historical achievements.
- **Interactive Matrix**: Allows users to inspect his formal positions on secularism, constitutional drafting, power sharing, political violence rejection, and pluralism.
- **Milestones Showcase**: Detailed case studies of his pivotal role in drafting the progressive 2014 Tunisian Constitution and championing political consensus during the 2013 national crisis.

### 3.8 Page 8: Advanced Search & Global Solidarity Portal (`/search`)
- **Global Search**: Unified search engine querying books, media titles, transcript text, quote keywords, and timeline milestones.
- **Solidarity Portal**: Dedicated section providing international news updates, human rights statements, and academic petitions for his release.

---

## 4. MongoDB Atlas Schema & Data Architecture

Application data is planned for MongoDB Atlas. The backend must connect only through authorized server-side configuration after environment access and schema are verified.

### 4.1 Collection: `books_authored`
```json
{
  "_id": "ObjectId",
  "bookId": "B-001",
  "titleAr": "الحريات العامة في الدولة الإسلامية",
  "titleEn": "Public Freedoms in the Islamic State",
  "category": "Political Philosophy",
  "publicationYear": 1993,
  "pages": 384,
  "publisher": "Dar Al-Shorouk",
  "summaryAr": "دراسة تأصيلية لشخصية المواطن وحقوق حريات التعبير والتجمع...",
  "coverImage": "resources/images/books/public_freedoms.jpg",
  "downloadUrl": "/downloads/pdf/public_freedoms.pdf",
  "tags": ["democracy", "human_rights", "freedoms"]
}
```

### 4.2 Collection: `books_about`
```json
{
  "_id": "ObjectId",
  "catalogId": "BA-012",
  "title": "The Islamist Challenge in Algeria and Tunisia",
  "author": "Michael Willis",
  "academicDegree": "Monograph",
  "publicationYear": 1996,
  "publisher": "C. Hurst & Co.",
  "analysisFocus": "Comparative study of Ennahda's democratic ideological shift under Ghannouchi.",
  "language": "English"
}
```

### 4.3 Collection: `timeline_events`
```json
{
  "_id": "ObjectId",
  "eventId": "TL-045",
  "year": 2014,
  "exactDate": "2014-01-26",
  "phase": "Post-Revolution Governance",
  "titleAr": "إقرار الدستور التونسي الجديد",
  "titleEn": "Passage of the New Tunisian Constitution",
  "descriptionAr": "التصويت بالأغلبية الساحقة على دستور 2014 بعد توافق وطني تاريخي...",
  "imagePath": "resources/images/timeline/constitution_2014.jpg",
  "relatedPositionIds": ["POS-012", "POS-034"]
}
```

### 4.4 Collection: `media_archive`
```json
{
  "_id": "ObjectId",
  "mediaId": "MED-089",
  "titleAr": "محاضرة في جامعة أكسفورد حول الإسلام والديمقراطية",
  "mediaType": "Lecture",
  "year": 1998,
  "durationMinutes": 64,
  "outlet": "Oxford Centre for Islamic Studies",
  "videoUrl": "https://youtube.com/watch?v=example",
  "transcriptSnippet": "إن الحرية هي أصل الإسلام، ولا معنى للإيمان بدون اختيار حر...",
  "thumbnail": "resources/images/media/oxford_1998.jpg",
  "category": "Academic Lectures"
}
```

### 4.5 Collection: `quotes`
```json
{
  "_id": "ObjectId",
  "quoteId": "Q-015",
  "themeCategory": "Democracy & Civic Statehood",
  "quoteAr": "الديمقراطية هي الآلية الأقدر في العصر الحديث لتجسيد المبادئ الإسلامية في الشورى والعدل.",
  "sourceBook": "الحريات العامة في الدولة الإسلامية",
  "pageNumber": 112,
  "featuredOnHome": true
}
```

### 4.6 Collection: `testimonials`
```json
{
  "_id": "ObjectId",
  "testimonialId": "TEST-032",
  "contributorName": "John Esposito",
  "contributorTitle": "Professor of International Affairs and Islamic Studies, Georgetown University",
  "quoteAr": "يمثل راشد الغنوشي أحد أهم الأصوات الإصلاحية التي نجحت في بناء الجسور بين الفكر الإسلامي والديمقراطية الحديثة.",
  "quoteEn": "Rached Ghannouchi represents one of the most significant reformist voices successfully bridging Islamic thought and modern democracy.",
  "contributorImage": "resources/images/testimonials/esposito.jpg"
}
```

---

## 5. RESTful API Endpoints Specification

The backend Node.js application exposes a clean REST API structure:

### 5.1 Content Retrieval Endpoints
- `GET /api/v1/homepage`: Returns hero content, featured quotes, latest media, and bibliographic highlights.
- `GET /api/v1/timeline`: Returns full chronological timeline events with category filtering (`?phase=exile`).
- `GET /api/v1/books/authored`: Retrieves authored books list with thematic filtering and pagination.
- `GET /api/v1/books/about`: Retrieves third-party academic literature list.
- `GET /api/v1/media`: Retrieves 115 archival media items and 54 supportive items (`?type=lecture&year=1998`).
- `GET /api/v1/quotes`: Retrieves quotes grouped by 8 thematic categories (`?theme=democracy`).
- `GET /api/v1/testimonials`: Retrieves 85 global testimonials (`?category=international_scholars`).
- `GET /api/v1/positions`: Retrieves 98 position topics and constitutional achievements.
- `GET /api/v1/search`: Global unified search querying all Collections (`?q=consensus&lang=ar`).

---

## 6. Static Asset & Resource Management (`resources/images/`)

Archival image assets are maintained in a structured directory layout:

```text
resources/
└── images/
    ├── hero/
    │   ├── ghannouchi_main_portrait.jpg
    │   └── parliament_speaker_hero.jpg
    ├── books/
    │   ├── public_freedoms_cover.jpg
    │   └── womens_rights_cover.jpg
    ├── timeline/
    │   ├── early_life_1941.jpg
    │   ├── london_exile_1995.jpg
    │   └── return_tunis_2011.jpg
    ├── media/
    │   └── thumbnails/
    └── testimonials/
        └── contributors/
```

- **Optimization Rules**: Images served in modern WebP format with JPEG fallbacks, pre-cached via CDN, and responsive sizing tags (`srcset`).

---

## 7. UI/UX Design System & Layout Guidelines

Following the visual identity of Ahmad Al-Sayed’s site:

- **RTL Typography**: Clean Naskh/Kufi Arabic web font (e.g., *Cairo* or *Amiri*) with high readability line-height (1.6).
- **Color Palette**:
  - *Primary*: Deep Navy Blue (`#1A2B4C`) — conveys academic authority and statehood dignity.
  - *Secondary*: Gold / Bronze Accent (`#C5A059`) — highlights key quotes, badges, and active navigation.
  - *Background*: Warm White / Soft Off-White (`#F9F9FB`) — ensures comfortable extended reading.
  - *Text Primary*: Charcoal Gray (`#2B2B2B`).
- **Navigation Controls**: Top sticky navbar with language switcher, global search icon, and section links.

---

## 8. Non-Functional & Security Requirements

- **Security**: Database credentials kept strictly inside `.env` environment variables. CORS restricts API calls to authorized frontend domains. Input sanitization prevents NoSQL injection and XSS attacks.
- **Performance**: Page load under 2 seconds on standard connections. MongoDB Atlas queries indexed on `tags`, `category`, `year`, and `titleAr`.
- **Accessibility**: Compliance with WCAG 2.1 AA standards, keyboard navigation, and aria-labels.

---

## 9. Development Phases & Deliverables Matrix

### Phase 1: Environment & Database Setup (Weeks 1–2)
- Initialize React + Vite frontend workspace with Tailwind CSS / RTL setup.
- Establish Node.js backend server and Mongoose connection to MongoDB Atlas cluster.
- Seed database with all 11 cataloged datasets.

### Phase 2: Core Page Development (Weeks 3–5)
- Implement Homepage, Biography/Timeline, and Library sections.
- Integrate asset management for `resources/images/`.

### Phase 3: Archive & Multimedia Integration (Weeks 6–7)
- Build Media Archive (169 items), Quotes Engine (8 themes), and Testimonials page (85 entries).
- Implement unified search endpoint.

### Phase 4: Testing & Deployment (Week 8)
- Comprehensive cross-device testing, API response optimization, and production server deployment.
