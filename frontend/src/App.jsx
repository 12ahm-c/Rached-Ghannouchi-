import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  getArticleById,
  getBookById,
  getCachedEntry,
  getCachedValue,
  getGallery,
  getHomepage,
  getPageContent,
  getPositionById,
  getTaxonomy,
  pageCacheKey,
  prefetchAllArchiveData,
  resolveAssetUrl,
  searchArchive,
} from './api/client.js';
import { pages } from './pages.js';
import { adaptArchiveRecord } from './archive-view.js';
import homePortraitArchivePhoto from './assets/optimized/home-portrait-archive.webp';
import writtenWorksCollage from './assets/optimized/written-works-collage.webp';
import writtenWorksCollageMobile from './assets/optimized/written-works-collage-mobile.webp';
import homePortraitImage from './assets/optimized/home-portrait-office-crop.webp';
import bioFormationArchiveImage from './assets/optimized/bio-era-formation.webp';
import bioExileArchiveImage from './assets/optimized/bio-era-exile.webp';
import bioReturnArchiveImage from './assets/optimized/bio-era-return.webp';
import approvedYouTubeVideos from '../../approved_youtube_videos.json';
import bookAboutLinks from '../../book_about_links.json';

const ATLAS_ICONS = [
  'auto_stories',
  'account_balance',
  'gavel',
  'diversity_3',
  'call_split',
  'balance',
  'public',
  'handshake',
];

// Curated stagger for the seven standing books: alternating elevations and slight tilts.
const SHELF_BOOK_STYLES = [
  { '--book-drop': '28px', '--book-tilt': '-2deg', '--book-height': '214px', '--book-width': '130px' },
  { '--book-drop': '6px', '--book-tilt': '1.3deg', '--book-height': '236px', '--book-width': '140px' },
  { '--book-drop': '32px', '--book-tilt': '-1deg', '--book-height': '208px', '--book-width': '128px' },
  { '--book-drop': '0px', '--book-tilt': '1.8deg', '--book-height': '242px', '--book-width': '142px' },
  { '--book-drop': '24px', '--book-tilt': '-1.6deg', '--book-height': '218px', '--book-width': '132px' },
  { '--book-drop': '4px', '--book-tilt': '1deg', '--book-height': '234px', '--book-width': '138px' },
  { '--book-drop': '30px', '--book-tilt': '-2.2deg', '--book-height': '210px', '--book-width': '130px' },
];

const MEDIA_CATEGORY_OPTIONS = [
  ['supportive_conference', 'مؤتمرات داعمة', 'Supportive conferences'],
  ['conference', 'مؤتمرات', 'Conferences'],
  ['seminar', 'ندوات', 'Seminars'],
  ['interview', 'حوارات ومقابلات', 'Interviews and dialogues'],
  ['lecture', 'محاضرات', 'Lectures'],
  ['speech', 'خطابات وتصريحات', 'Speeches and statements'],
];

const VIDEO_APPEARANCE_ORDER = { 'Direct Appearance': 0, Interview: 1, 'Main Subject': 2, 'Related Discussion': 3 };
const VIDEO_FEATURED_YEARS = { 2018: 0, 2017: 1, 2014: 2 };
const videoContentYear = (record) => {
  const titleYear = String(record.title || '').match(/\b(?:19|20)\d{2}\b/)?.[0];
  return Number(titleYear || String(record.publishedAt || '').slice(0, 4)) || 0;
};
const CURATED_YOUTUBE_RECORDS = [...approvedYouTubeVideos]
  .sort((a, b) => {
    const appearanceDelta = (VIDEO_APPEARANCE_ORDER[a.relevanceType] ?? 4) - (VIDEO_APPEARANCE_ORDER[b.relevanceType] ?? 4);
    if (appearanceDelta) return appearanceDelta;
    const yearA = videoContentYear(a);
    const yearB = videoContentYear(b);
    const featuredYearDelta = (VIDEO_FEATURED_YEARS[yearA] ?? 3) - (VIDEO_FEATURED_YEARS[yearB] ?? 3);
    if (featuredYearDelta) return featuredYearDelta;
    const yearDelta = yearB - yearA;
    if (yearDelta) return yearDelta;
    return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
  })
  .map((record) => ({
  ...record,
  id: `youtube_${record.videoId}`,
  type: 'video',
  href: '/media',
  }));

const copy = {
  ar: {
    brandName: 'راشد الغنوشي',
    brandSub: '',
    title: 'راشد الغنوشي',
    heroLine1: 'رائد الفكر الإسلامي الديمقراطي',
    heroLine2: 'راشد الغنوشي',
    heroIntro: 'من أبرز المفكرين الإسلاميين في العصر الحديث؛ جمع بين بناء الفكرة واختبارها في الواقع، وترك مشروعًا فكريًا وتجربةً سياسيةً تستحقان القراءة والتأمل.',
    heroCtaPrimary: 'استكشاف مسيرة الشيخ',
    heroCtaSecondary: 'الإنتاج الكتابي',
    metricBooks: 'كتاباً مؤلفاً',
    metricMedia: 'مادة مرئية وصوتية',
    metricTestimonials: 'شهادة دولية موثقة',
    metricPositions: 'موقفاً ومحطة فكرية',
    ribbonStudies: 'دراسات وكتب عنه',
    ribbonArticles: 'مقال منشور',
    ribbonQuotes: 'اقتباس موثق',
    ribbonTimeline: 'محطة زمنية',
    ribbonAchievements: 'إنجاز تاريخي',
    ribbonPhotos: 'صورة أرشيفية موثقة',
    ribbonWrittenWorks: 'إنتاج كتابي',
    ribbonVideos: 'فيديو موثق',
    atlasKicker: 'المشروع الفكري',
    atlasTitle: 'المحاور الثمانية للمشروع الإصلاحي',
    atlasMore: 'استكشاف المشروع الفكري كاملاً',
    topicsCountLabel: 'موضوع وموقف',
    libraryKicker: 'الإنتاج الكتابي',
    libraryTitle: 'المؤلفات والمقالات والدراسات',
    libraryTabAuthored: 'المؤلفات',
    libraryTabArticles: 'المقالات',
    libraryTabAbout: 'دراسات عنه',
    libraryAllLink: 'تصفح الإنتاج الكتابي كاملاً',
    originalSource: 'المصدر الأصلي',
    backToArticles: 'العودة إلى المقالات',
    relatedArticlesTitle: 'مقالات ذات صلة',
    prevArticle: 'المقال الأحدث',
    nextArticle: 'المقال الأقدم',
    minRead: 'دقائق قراءة',
    openBook: 'عرض الكتاب',
    openArticle: 'قراءة المقال',
    openLecture: 'عرض المادة المرئية',
    relatedBooksFromDb: 'مقالات ذات صلة',
    relatedVideosFromDb: 'تسجيلات ومحاضرات ذات صلة',
    citedInTopics: 'مواضيع في المشروع الفكري تستشهد بهذا الكتاب',
    backToBooks: 'العودة إلى الإنتاج الكتابي',
    prevBook: 'الكتاب السابق',
    nextBook: 'الكتاب التالي',
    timelineKicker: 'الخط الزمني الموسّع',
    timelineTitle: 'ستة عقود من التحولات التاريخية (1941–الآن)',
    timelineMore: 'استعراض الخط الزمني الكامل',
    eventsLabel: 'محطة',
    mediaKicker: 'النتاج المرئي',
    mediaMore: 'استكشاف النتاج المرئي',
    testimonialsKicker: 'قالوا عنه',
    testimonialsMore: 'قراءة كل الشهادات',
    galleryKicker: 'صور من المسيرة',
    galleryTitle: 'شواهد مصوّرة من مسيرته',
    galleryMore: 'عرض كل الصور',
    footerSub: '',
    skipToContent: 'انتقل إلى المحتوى',
    notFound: 'الصفحة غير موجودة',
    backHome: 'العودة للرئيسية',
    language: 'EN',
    loading: 'جارٍ تحميل المحتوى من قاعدة البيانات…',
    unavailableTitle: 'مصدر المحتوى غير متاح',
    unavailableText: 'تعذر جلب المحتوى حاليًا. يرجى التحقق من تشغيل خادم الموقع.',
    errorTitle: 'تعذر تحميل المحتوى',
    errorText: 'حدث خطأ أثناء طلب المحتوى. حاول مرة أخرى.',
    retry: 'إعادة المحاولة',
    emptyTitle: 'لا توجد نتائج مطابقة',
    emptyText: 'لم يُرجع مصدر البيانات سجلات لهذا القسم أو لهذا المرشح.',
    all: 'الكل',
    searchPlaceholder: 'ابحث في الكتب، الاقتباسات، المواقف، السيرة، الشهادات، والمرئيات…',
    searchLabel: 'بحث شامل في الموقع',
    submit: 'بحث',
    noSearch: 'أدخل كلمة أو عبارة للبحث في محتوى الموقع.',
    resultCount: 'عدد النتائج',
    previous: 'السابق',
    next: 'التالي',
    clear: 'مسح المرشحات',
    details: 'قراءة التفاصيل',
    readArticle: 'قراءة المقال الكامل',
    close: 'إغلاق التفاصيل',
    copyQuote: 'نسخ الاقتباس',
    shareQuote: 'مشاركة',
    downloadCard: 'تنزيل البطاقة',
    copied: 'تم نسخ النص بنجاح.',
    copyFailed: 'تعذر النسخ من هذا المتصفح.',
    shared: 'تم فتح نافذة المشاركة.',
    shareFallback: 'المشاركة غير متاحة هنا؛ يمكنك نسخ النص ومشاركته يدويًا.',
    downloaded: 'تم تنزيل بطاقة الاقتباس.',
    downloadBook: 'تنزيل الكتاب',
    openReference: 'فتح المرجع',
    watchVideo: 'مشاهدة المادة',
    archivalOnly: 'مادة توثيقية',
    noDetails: 'لا تتوفر حقول تفصيلية إضافية لهذه المادة.',
    prevQuote: 'الاقتباس السابق',
    nextQuote: 'الاقتباس التالي',
    pauseQuotes: 'إيقاف التبديل التلقائي',
    playQuotes: 'تشغيل التبديل التلقائي',
    tocTitle: 'محتويات المقال',
    backToReform: 'العودة إلى المشروع الفكري',
    relatedTopicsTitle: 'مواضيع أخرى في المحور نفسه',
    prevTopic: 'الموضوع السابق',
    nextTopic: 'الموضوع التالي',
  },
  en: {
    brandName: 'Rached Ghannouchi',
    brandSub: '',
    title: 'Rached Ghannouchi',
    heroLine1: 'A Pioneer of Islamic Democratic Thought',
    heroLine2: 'Rached Ghannouchi',
    heroIntro: 'One of the modern era’s leading Islamic thinkers, he brought ideas into public life and left a body of thought and political experience worth exploring.',
    heroCtaPrimary: 'Explore Biography & Timeline',
    heroCtaSecondary: 'Written Works',
    metricBooks: 'Authored Books',
    metricMedia: 'Media Records',
    metricTestimonials: 'Global Testimonials',
    metricPositions: 'Reform Positions',
    ribbonStudies: 'Studies About Him',
    ribbonArticles: 'Published Articles',
    ribbonQuotes: 'Documented Quotes',
    ribbonTimeline: 'Timeline Events',
    ribbonAchievements: 'Achievements',
    ribbonPhotos: 'Archival Photos',
    ribbonWrittenWorks: 'Written works',
    ribbonVideos: 'Videos',
    atlasKicker: 'The Intellectual Project',
    atlasTitle: 'The Eight Axes of the Intellectual Project',
    atlasMore: 'Explore the Full Intellectual Project',
    topicsCountLabel: 'topics & positions',
    libraryKicker: 'Written Works',
    libraryTitle: 'Books, Articles & Studies',
    libraryTabAuthored: 'Authored Books',
    libraryTabArticles: 'Articles',
    libraryTabAbout: 'Studies About Him',
    libraryAllLink: 'Browse All Written Works',
    originalSource: 'Original Source',
    backToArticles: 'Back to Articles',
    relatedArticlesTitle: 'Related Articles',
    prevArticle: 'Newer article',
    nextArticle: 'Older article',
    minRead: 'min read',
    openBook: 'Open book',
    openArticle: 'Read article',
    openLecture: 'View in media archive',
    relatedBooksFromDb: 'Related published articles in the archive',
    relatedVideosFromDb: 'Related lectures & recordings in the archive',
    citedInTopics: 'Intellectual Project topics citing this book',
    backToBooks: 'Back to Written Works',
    prevBook: 'Previous book',
    nextBook: 'Next book',
    timelineKicker: 'Extended Timeline',
    timelineTitle: 'Six Decades of Historical Transformation (1941–Present)',
    timelineMore: 'View Full Timeline',
    eventsLabel: 'events',
    mediaKicker: 'Recorded talks and media',
    mediaMore: 'Explore visual works',
    testimonialsKicker: 'Testimonials',
    testimonialsMore: 'Read All Testimonials',
    galleryKicker: 'Photographs from his life and work',
    galleryTitle: 'Images and moments from his journey',
    galleryMore: 'View All Photos',
    footerSub: '',
    skipToContent: 'Skip to content',
    notFound: 'Page not found',
    backHome: 'Back to home',
    language: 'AR',
    loading: 'Loading records from the database…',
    unavailableTitle: 'Content source unavailable',
    unavailableText: 'Archive records could not be loaded. Make sure the API server is running.',
    errorTitle: 'Could not load content',
    errorText: 'The content request failed. Try again.',
    retry: 'Retry',
    emptyTitle: 'No matching results',
    emptyText: 'The data source returned no records for this section or filter.',
    all: 'All',
    searchPlaceholder: 'Search books, quotes, positions, biography, testimonials, and media…',
    searchLabel: 'Search this website',
    submit: 'Search',
    noSearch: 'Enter a search term to search this website.',
    resultCount: 'Results',
    previous: 'Previous',
    next: 'Next',
    clear: 'Clear filters',
    details: 'Read details',
    readArticle: 'Read full article',
    close: 'Close details',
    copyQuote: 'Copy quotation',
    shareQuote: 'Share',
    downloadCard: 'Download card',
    copied: 'Text copied.',
    copyFailed: 'This browser could not copy the text.',
    shared: 'Share dialog opened.',
    shareFallback: 'Sharing is unavailable; copy the text to share manually.',
    downloaded: 'Quotation card downloaded.',
    downloadBook: 'Download Book',
    openReference: 'Open Reference',
    watchVideo: 'Watch recording',
    archivalOnly: 'Archival reference record',
    noDetails: 'No additional details are available for this record.',
    prevQuote: 'Previous quote',
    nextQuote: 'Next quote',
    pauseQuotes: 'Pause auto-rotation',
    playQuotes: 'Resume auto-rotation',
    tocTitle: 'Article Contents',
    backToReform: 'Back to Intellectual Project',
    relatedTopicsTitle: 'Related Topics in This Axis',
    prevTopic: 'Previous topic',
    nextTopic: 'Next topic',
  },
};

function MsIcon({ name, className = '' }) {
  const svgProps = {
    className: `material-symbols-outlined ${className}`,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    focusable: 'false',
    'aria-hidden': true,
  };

  // Header icons are inline SVGs so they do not flash font ligature names while
  // the remotely hosted Material Symbols font is still loading.
  switch (name) {
    case 'home': return <svg {...svgProps}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
    case 'info': return <svg {...svgProps}><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></svg>;
    case 'history_edu': return <svg {...svgProps}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zM4 5.5v13M8 7h8m-8 4h5" /><path d="m14 15 4-4 2 2-4 4-3 1z" /></svg>;
    case 'auto_stories': return <svg {...svgProps}><path d="M12 6.5C9.5 4.5 6.5 4 3 5v14c3.5-1 6.5-.5 9 1.5m0-14C14.5 4.5 17.5 4 21 5v14c-3.5-1-6.5-.5-9 1.5zm0 0v14" /></svg>;
    case 'account_tree': return <svg {...svgProps}><circle cx="12" cy="5" r="2.5" /><circle cx="6" cy="19" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M12 7.5v4m-6 5v-2a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2" /></svg>;
    case 'format_quote': return <svg {...svgProps}><path d="M10 11H5V7h6v6a5 5 0 0 1-5 5m13-7h-5V7h6v6a5 5 0 0 1-5 5" /></svg>;
    case 'play_circle': return <svg {...svgProps}><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4z" /></svg>;
    case 'record_voice_over': return <svg {...svgProps}><circle cx="9" cy="8" r="3" /><path d="M3 19v-1a6 6 0 0 1 12 0v1zm13-9a3 3 0 0 0 0-5m2 8a6 6 0 0 0 0-11" /></svg>;
    case 'workspace_premium': return <svg {...svgProps}><circle cx="12" cy="10" r="6" /><path d="m9 15-1 6 4-2 4 2-1-6m-3-8 1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 9.3l2-.3z" /></svg>;
    case 'search': return <svg {...svgProps}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>;
    case 'close': return <svg {...svgProps}><path d="m6 6 12 12M18 6 6 18" /></svg>;
    case 'more_horiz': return <svg {...svgProps}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>;
    default: return <span className={`material-symbols-outlined ${className}`} aria-hidden="true">{name}</span>;
  }
}

function searchRecordHref(record, query) {
  const id = record?.id ? encodeURIComponent(record.id) : '';
  const type = record?.type || '';
  if (id && (type === 'authoredBook' || type === 'bookAbout')) return `/books/${id}`;
  if (id && type === 'article') return `/articles/${id}`;
  if (id && type === 'topicPosition') return `/positions/${id}`;
  return `/search?q=${encodeURIComponent(query)}${id ? `&focus=${id}` : ''}`;
}

function HighlightedText({ value, query }) {
  const text = String(value || '');
  const term = String(query || '').trim();
  if (!text || !term) return text;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'giu'));
  return parts.map((part, index) => part.toLocaleLowerCase() === term.toLocaleLowerCase()
    ? <mark className="search-highlight" key={`${part}-${index}`}>{part}</mark>
    : <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>);
}

function Header({ lang, setLang, t }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navPages = useMemo(
    () => ['home', 'biography', 'positions', 'books', 'quotes', 'media', 'testimonials', 'achievements', 'about']
      .map((key) => pages.find((page) => page.key === key))
      .filter(Boolean),
    [],
  );
  const mobilePrimaryPages = ['home', 'books', 'biography', 'positions'].map((key) => pages.find((page) => page.key === key)).filter(Boolean);
  const mobileMorePages = pages.filter((page) => !mobilePrimaryPages.some((primary) => primary.key === page.key));
  const morePageIsActive = mobileMorePages.some((page) => location.pathname === page.path || location.pathname.startsWith(`${page.path}/`));
  const mobileNavLabel = (page) => {
    if (lang === 'ar') return ({ home: 'الرئيسية', books: 'الكتب', biography: 'السيرة', positions: 'المشروع', quotes: 'اقتباسات' })[page.key] || page.navAr || page.ar;
    return ({ home: 'Home', books: 'Books', biography: 'Biography', positions: 'Project', quotes: 'Quotes' })[page.key] || page.navEn || page.en;
  };

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  const scrollHomeToTop = () => {
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      root.style.scrollBehavior = previousBehavior;
    });
  };

  return (
    <>
    <header className="site-header">
      <div className="shell-inner header-bar">
        <Link className="brand" to="/" aria-label={t.title}>
          <span className="brand-text">
            <strong>{t.brandName}</strong>
          </span>
        </Link>

        <nav className="main-nav" aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
          {navPages.map((page) => (
            <NavLink
              key={page.path}
              to={page.path}
              end={page.path === '/'}
              onClick={page.path === '/' ? scrollHomeToTop : undefined}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <MsIcon name={page.msIcon || 'article'} />
              <span>{lang === 'ar' ? (page.navAr || page.ar) : (page.navEn || page.en)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <button className="icon-circle-btn" type="button" onClick={() => setSearchOpen(true)} aria-label={t.searchLabel}>
            <MsIcon name="search" />
          </button>

        </div>
      </div>

    </header>
    <nav className="mobile-bottom-nav" aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
      {mobilePrimaryPages.map((page) => <NavLink key={page.path} to={page.path} end={page.path === '/'} onClick={page.path === '/' ? scrollHomeToTop : undefined} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><MsIcon name={page.msIcon || 'article'} /><span>{mobileNavLabel(page)}</span></NavLink>)}
      <button className={`nav-link mobile-more-toggle${moreOpen || morePageIsActive ? ' active' : ''}`} type="button" aria-expanded={moreOpen} aria-controls="mobile-more-panel" onClick={() => setMoreOpen((open) => !open)}><MsIcon name={moreOpen ? 'close' : 'more_horiz'} /><span>{lang === 'ar' ? 'المزيد' : 'More'}</span></button>
    </nav>
    <nav className="mobile-more-panel" id="mobile-more-panel" aria-label={lang === 'ar' ? 'بقية الصفحات' : 'More pages'} hidden={!moreOpen}>
      {mobileMorePages.map((page) => <NavLink key={page.path} to={page.path} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><MsIcon name={page.msIcon || 'article'} /><span>{lang === 'ar' ? (page.navAr || page.ar) : (page.navEn || page.en)}</span></NavLink>)}
    </nav>
    {searchOpen && <SearchModal lang={lang} t={t} onClose={() => setSearchOpen(false)} />}
    </>
  );
}

function SearchModal({ lang, t, onClose }) {
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState({ status: 'idle', data: [], error: null });
  const inputRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', closeOnEscape);
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResult({ status: 'idle', data: [], error: null });
      return undefined;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setResult({ status: 'loading', data: [], error: null });
      searchArchive({ q: term, lang, page: 1, limit: 8, signal: controller.signal })
        .then((response) => setResult({ status: 'success', data: response.data || [], error: null }))
        .catch((error) => { if (error.name !== 'AbortError') setResult({ status: 'error', data: [], error }); });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, lang]);

  const submit = (event) => {
    event.preventDefault();
    setQuery(draft.trim());
  };

  return (
    <div className="search-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="search-modal" role="dialog" aria-modal="true" aria-labelledby="search-modal-title">
        <header className="search-modal-heading">
          <div><span className="section-kicker">{lang === 'ar' ? 'بحث شامل' : 'SEARCH THE ARCHIVE'}</span><h2 id="search-modal-title">{t.searchLabel}</h2></div>
          <button className="search-modal-close" type="button" onClick={onClose} aria-label={t.close}><MsIcon name="close" /></button>
        </header>
        <form className="search-modal-form" onSubmit={submit}>
          <MsIcon name="search" />
          <input ref={inputRef} type="search" value={draft} maxLength={200} placeholder={t.searchPlaceholder} onChange={(event) => { setDraft(event.target.value); setQuery(event.target.value.trim()); }} />
          <button type="submit">{t.submit}</button>
        </form>
        <div className="search-modal-results" aria-live="polite">
          {result.status === 'idle' && <p className="search-modal-hint">{lang === 'ar' ? 'اكتب كلمتين على الأقل للبحث في الكتب والسيرة والاقتباسات والمرئيات.' : 'Type at least two characters to search books, biography, quotes, and media.'}</p>}
          {result.status === 'loading' && <p className="search-modal-hint">{t.loading}</p>}
          {result.status === 'error' && <p className="search-modal-hint">{t.errorText}</p>}
          {result.status === 'success' && result.data.length === 0 && <p className="search-modal-hint">{t.emptyText}</p>}
          {result.status === 'success' && result.data.map((record) => {
            const view = adaptArchiveRecord(record, lang, 'search');
            const href = searchRecordHref(record, query);
            return <Link className="search-modal-result" key={record.id} to={href} onClick={onClose}>
              <span>{view.typeLabel}</span><strong><HighlightedText value={view.title} query={query} /></strong><small><HighlightedText value={view.body} query={query} /></small><MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
            </Link>;
          })}
          {result.status === 'success' && result.data.length > 0 && <Link className="search-modal-all" to={`/search?q=${encodeURIComponent(query)}`} onClick={onClose}>{lang === 'ar' ? 'عرض جميع النتائج' : 'View all results'}<MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></Link>}
        </div>
      </section>
    </div>
  );
}

function RemoteState({ status, error, retry, t }) {
  if (status === 'loading') {
    return (
      <div className="skeleton-grid" role="status" aria-label={t.loading}>
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
    );
  }
  if (status !== 'error') return null;
  const unavailable = error?.code === 'DATA_SOURCE_UNAVAILABLE' || error?.status === 503;
  return (
    <div className="request-state request-error" role="alert">
      <h2>{unavailable ? t.unavailableTitle : t.errorTitle}</h2>
      <p>{unavailable ? t.unavailableText : t.errorText}</p>
      <button className="btn btn-outline btn-sm" type="button" onClick={retry}>{t.retry}</button>
    </div>
  );
}

function EmptyState({ t }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol" aria-hidden="true">✦</span>
      <h2>{t.emptyTitle}</h2>
      <p>{t.emptyText}</p>
    </div>
  );
}

function downloadQuotationCard(view, lang) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable');

  context.fillStyle = '#0D1014';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#151A22';
  context.fillRect(36, 36, canvas.width - 72, canvas.height - 72);
  context.strokeStyle = '#D4AF37';
  context.lineWidth = 2;
  context.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);
  context.fillStyle = '#D4AF37';
  context.fillRect(36, 36, canvas.width - 72, 6);

  context.textAlign = lang === 'ar' ? 'right' : 'left';
  context.direction = lang === 'ar' ? 'rtl' : 'ltr';
  context.fillStyle = '#D4AF37';
  context.font = '600 24px "Readex Pro", "Segoe UI", Tahoma, Arial, sans-serif';
  context.fillText(lang === 'ar' ? '✦ راشد الغنوشي · اقتباس موثق' : '✦ Rached Ghannouchi · Quotation', lang === 'ar' ? 1100 : 100, 118);

  context.fillStyle = '#F2EDE4';
  context.font = 'bold 38px "Readex Pro", "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
  const words = String(view.quoteText || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > 960) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  const visibleLines = lines.slice(0, 6);
  if (lines.length > visibleLines.length) visibleLines[visibleLines.length - 1] = `${visibleLines.at(-1).replace(/[.…]+$/, '')}…`;
  let y = Math.max(220, 315 - visibleLines.length * 28);
  for (const text of visibleLines) {
    context.fillText(text, lang === 'ar' ? 1100 : 100, y, 960);
    y += 58;
  }

  const metaLine = [view.sourceBook, view.year].filter(Boolean).join(' · ');
  if (metaLine) {
    context.fillStyle = '#A3ABB8';
    context.font = '500 22px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
    context.fillText(metaLine, lang === 'ar' ? 1100 : 100, 575, 960);
  }

  const anchor = document.createElement('a');
  anchor.download = 'rached-ghannouchi-quote.png';
  anchor.href = canvas.toDataURL('image/png');
  anchor.click();
}

/* ============================================================================
   Auto-Rotating Homepage Quote Spotlight (every 5 seconds, no numbering, no details button)
   ============================================================================ */

function QuoteCarousel({ quotes, lang, t }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const items = useMemo(() => (Array.isArray(quotes) ? quotes.filter((q) => q?.quote_text) : []), [quotes]);

  useEffect(() => {
    if (items.length <= 1 || paused) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  if (items.length === 0) return null;
  const active = items[index % items.length];
  const prev = () => setIndex((current) => (current - 1 + items.length) % items.length);
  const next = () => setIndex((current) => (current + 1) % items.length);

  return (
    <section
      className="quote-spotlight"
      aria-roledescription="carousel"
      aria-label={lang === 'ar' ? 'اقتباسات مختارة متبدلة' : 'Rotating featured quotations'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="quote-spotlight-inner">
        <div className="quote-slide" key={active.id || index} aria-live="polite">
          <span className="quote-mark" aria-hidden="true">«</span>
          <blockquote>{active.quote_text}</blockquote>
          <div className="quote-meta-line">
            {active.sourceBook && <span className="source-book">{active.sourceBook}</span>}
            {active.sourceBook && active.year && <span aria-hidden="true">•</span>}
            {active.year && <span className="mono">{active.year}</span>}
            {(active.sourceBook || active.year) && active.cleanGroup && <span aria-hidden="true">•</span>}
            {active.cleanGroup && <span>{active.cleanGroup}</span>}
          </div>
        </div>

        {items.length > 1 && (
          <div className="quote-carousel-controls">
            <button type="button" className="quote-nav-btn" aria-label={t.prevQuote} onClick={prev}>
              <MsIcon name={lang === 'ar' ? 'chevron_right' : 'chevron_left'} />
            </button>
            <div className="quote-progress-track" aria-hidden="true">
              <div
                key={`${index}-${paused}`}
                className={`quote-progress-fill${paused ? ' paused' : ''}`}
              />
            </div>
            <button
              type="button"
              className="quote-nav-btn"
              aria-label={paused ? t.playQuotes : t.pauseQuotes}
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
            >
              <MsIcon name={paused ? 'play_arrow' : 'pause'} />
            </button>
            <button type="button" className="quote-nav-btn" aria-label={t.nextQuote} onClick={next}>
              <MsIcon name={lang === 'ar' ? 'chevron_left' : 'chevron_right'} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function PhotoLightbox({ photo, lang, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const handleClose = () => onClose();
    if (!dialog.open) dialog.showModal();
    dialog.addEventListener('close', handleClose);
    closeRef.current?.focus();
    return () => {
      dialog.removeEventListener('close', handleClose);
      if (dialog.open) dialog.close();
    };
  }, [onClose]);

  return (
    <dialog
      className="archive-dialog"
      ref={dialogRef}
      aria-labelledby="lightbox-title"
      onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current.close(); }}
    >
      <div className="detail-dialog-shell">
        <header className="detail-dialog-header">
          <div>
            <span className="record-category">{photo.date || (lang === 'ar' ? 'صورة موثقة' : 'Documented photo')}</span>
            <h2 id="lightbox-title">{photo.title}</h2>
          </div>
          <button ref={closeRef} className="dialog-close" type="button" aria-label={copy[lang].close} onClick={() => dialogRef.current?.close()}>×</button>
        </header>
        <img className="lightbox-image" src={resolveAssetUrl(photo.url)} alt={photo.description || photo.title} />
        <dl className="detail-meta-strip">
          {photo.date && <div><dt>{lang === 'ar' ? 'التاريخ' : 'Date'}</dt><dd>{photo.date}</dd></div>}
          {photo.platform && <div><dt>{lang === 'ar' ? 'المصدر' : 'Source'}</dt><dd>{photo.platform}</dd></div>}
          {photo.width > 0 && <div><dt>{lang === 'ar' ? 'الأبعاد' : 'Dimensions'}</dt><dd className="mono">{photo.width}×{photo.height}</dd></div>}
        </dl>
        {photo.pageUrl && (
          <div>
            <a className="btn btn-gold btn-sm" href={photo.pageUrl} target="_blank" rel="noreferrer noopener">
              <MsIcon name="open_in_new" />
              <span>{lang === 'ar' ? 'فتح صفحة المصدر (Wikimedia)' : 'View Source Page (Wikimedia)'}</span>
            </a>
          </div>
        )}
      </div>
    </dialog>
  );
}

function ArchiveVideoPlayer({ view, lang, compact = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [view.videoId, view.embedUrl]);
  const isArabic = lang === 'ar';
  if (!view.embedUrl && !view.sourceUrl) return null;
  const playerSrc = view.embedUrl ? (() => {
    const url = new URL(view.embedUrl);
    url.searchParams.set('autoplay', '1');
    url.searchParams.set('playsinline', '1');
    url.searchParams.set('rel', '0');
    return url.toString();
  })() : '';

  return (
    <section className={compact ? 'media-only-player' : 'detail-section'}>
      <h3>{isArabic ? 'مشغّل الفيديو' : 'Video player'}</h3>
      {view.embedUrl && !failed ? (
        <div className="media-player-inline">
          <iframe
            key={view.videoId || view.embedUrl}
            title={`${view.title} video player`}
            src={playerSrc}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onError={() => setFailed(true)}
          />
        </div>
      ) : (
        <p className="video-player-fallback" role="status">
          {isArabic ? 'يتعذّر تشغيل هذا الفيديو داخل الموقع. يمكنك فتحه على يوتيوب.' : 'This video cannot be played here. You can open it on YouTube.'}
        </p>
      )}
      {view.sourceUrl && (
        <a className="video-player-source" href={view.sourceUrl} target="_blank" rel="noreferrer noopener">
          {isArabic ? 'مشاهدة على يوتيوب' : 'Open on YouTube'}
        </a>
      )}
    </section>
  );
}

function ArchiveDetailsDialog({ record, lang, t, pageKey, onClose }) {
  const view = adaptArchiveRecord(record, lang, pageKey);
  const videoOnly = view.kind === 'video' || view.kind === 'supportiveVideo';

  return (
    <div
      className={`archive-dialog${videoOnly ? ' archive-dialog-video-only' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={videoOnly ? (lang === 'ar' ? 'مشاهدة الفيديو' : 'Video player') : undefined}
      aria-labelledby={videoOnly ? undefined : 'archive-detail-title'}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={videoOnly ? 'detail-dialog-shell media-only-dialog-shell' : 'detail-dialog-shell'}>
        {videoOnly ? (
          <>
            <button className="dialog-close media-only-dialog-close" type="button" aria-label={t.close} onClick={onClose}>×</button>
            <ArchiveVideoPlayer key={view.videoId || view.embedUrl} view={view} lang={lang} compact />
          </>
        ) : (
          <>
        <header className="detail-dialog-header">
          <div>
            <span className="record-category">{view.typeLabel}</span>
            <h2 id="archive-detail-title">{view.title}</h2>
            {view.originalTitle && <div className="book-card-orig">{view.originalTitle}</div>}
          </div>
          <button className="dialog-close" type="button" aria-label={t.close} onClick={onClose}>×</button>
        </header>

        {view.image && (
          <img className="lightbox-image" src={resolveAssetUrl(view.image)} alt={view.imageAlt} loading="lazy" referrerPolicy="no-referrer" />
        )}

        {view.metadata.length > 0 && (
          <dl className="detail-meta-strip">
            {view.metadata.map((item, idx) => (
              <div key={`${item.label}-${idx}`}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {videoOnly && <ArchiveVideoPlayer key={view.videoId || view.embedUrl} view={view} lang={lang} />}

        {view.detailSections.map((section) => (
          <section className="detail-section" key={section.title}>
            <h3>{section.title}</h3>
            <dl className="detail-fields">
              {section.fields.map((field, index) => (
                <div className="detail-field" key={`${field.label}-${index}`}>
                  <dt>{field.label}</dt>
                  <dd>{field.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        {view.sourceUrl && view.kind !== 'video' && view.kind !== 'supportiveVideo' && (
          <div>
            <a className="btn btn-gold" href={view.sourceUrl} target="_blank" rel="noreferrer noopener">
              <MsIcon name="open_in_new" />
              <span>{view.sourceLabel}</span>
            </a>
          </div>
        )}

        {view.detailSections.length === 0 && !view.body && (
          <p className="archive-summary">{t.noDetails}</p>
        )}
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   Book Monograph Card — NO numbering, NO details button, NO PDF label,
   with a direct Download Book button
   ============================================================================ */

function StudyAboutCard({ record, lang }) {
  const view = adaptArchiveRecord(record, lang, 'books');
  const title = record.displayTitle || view.title;
  const orig = record.originalTitle || view.originalTitle || '';
  const author = record.author || '';
  const year = record.publicationYear || view.year || '';
  const publisher = record.publisher || '';
  const language = record.language || '';
  const summary = record.summary || record.analyticalFocus || view.body || '';
  const category = record.cleanCategory || view.groupLabel || '';
  const directReferenceUrl = view.sourceUrl || bookAboutLinks[record.id] || '';

  return (
    <article className="study-card">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="study-card-head">
          <span className="study-card-badge">
            <MsIcon name="school" />
            <span>{category || (lang === 'ar' ? 'دراسة عن راشد الغنوشي' : 'Study about Rached Ghannouchi')}</span>
          </span>
          {year && <span className="study-card-year">{year}</span>}
        </div>

        <h3 className="study-card-title">{title}</h3>
        {orig && <div className="study-card-orig">{orig}</div>}
        {author && (
          <div className="study-card-author">
            <MsIcon name="person" />
            <span>{author}</span>
          </div>
        )}
        {summary && <p className="study-card-summary">{summary}</p>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {(publisher || language) && (
          <div className="study-card-meta">
            {publisher && <span className="study-meta-pill"><MsIcon name="business" /><span>{publisher}</span></span>}
            {language && <span className="study-meta-pill"><MsIcon name="translate" /><span>{language}</span></span>}
          </div>
        )}
        <footer className="study-card-actions">
          {directReferenceUrl && (
            <a className="study-action-btn primary" href={directReferenceUrl} target="_blank" rel="noreferrer noopener">
              <MsIcon name={/\.pdf(?:$|[?#])/i.test(directReferenceUrl) ? 'picture_as_pdf' : 'open_in_new'} />
              <span>{lang === 'ar' ? 'اطّلاع على الكتاب أو الدراسة' : 'View book or study'}</span>
            </a>
          )}
        </footer>
      </div>
    </article>
  );
}

function AchievementCard({ record, lang = 'ar' }) {
  const text = record.displayTitle || record.title || record.description || '';
  const category = record.category || '';
  return (
    <article className="achievement-card">
      <header className="achievement-card-head">
        <span className="achievement-card-category">{category || (lang === 'ar' ? '\\u0645\\u062d\\u0637\\u0629 \\u0645\\u0648\\u062b\\u0642\\u0629' : 'Documented milestone')}</span>
      </header>
      <h3>{text}</h3>
    </article>
  );
}

function BookMonographCard({ record, lang, t }) {
  const view = adaptArchiveRecord(record, lang, 'books');
  const isAbout = view.kind === 'bookAbout';
  if (isAbout) return <StudyAboutCard record={record} lang={lang} />;
  const coverUrl = resolveAssetUrl(view.image);
  const bookHref = record?.id ? `/books/${encodeURIComponent(record.id)}` : null;
  return (
    <article className="lib-book-card">
      {coverUrl ? (
        bookHref ? (
          <Link to={bookHref} className="book-cover-frame lib-book-cover has-img" aria-label={view.title}>
            <img
              className="book-cover-img lib-book-cover-img"
              src={coverUrl}
              alt={view.imageAlt || view.title}
              loading="lazy"
            />
          </Link>
        ) : (
          <div className="book-cover-frame lib-book-cover has-img">
            <img
              className="book-cover-img lib-book-cover-img"
              src={coverUrl}
              alt={view.imageAlt || view.title}
              loading="lazy"
            />
          </div>
        )
      ) : (
        <div className="book-spine-cover lib-book-cover lib-book-cover-fallback">
          <div className="book-spine-cover-top">
            <span>{isAbout ? (lang === 'ar' ? 'دراسة عنه' : 'STUDY') : (lang === 'ar' ? 'مؤلَّف' : 'BOOK')}</span>
            <span>{view.year || ''}</span>
          </div>
          <div className="book-spine-cover-title">
            {bookHref ? <Link to={bookHref} style={{ color: 'inherit' }}>{view.title}</Link> : view.title}
          </div>
          <div className="book-spine-cover-author">
            <span>{isAbout ? (record.author || '') : (lang === 'ar' ? 'راشد الغنوشي' : 'Rached Ghannouchi')}</span>
            <MsIcon name={isAbout ? 'school' : 'menu_book'} />
          </div>
        </div>
      )}

      <div className="book-card-body lib-book-body">
        <span className="book-card-category lib-book-pill">
          {[view.groupLabel, view.year].filter(Boolean).join(' • ') || view.typeLabel}
        </span>
        <h3>
          {bookHref ? <Link to={bookHref} style={{ color: 'inherit' }}>{view.title}</Link> : view.title}
        </h3>
        {view.originalTitle && <div className="book-card-orig lib-book-orig">{view.originalTitle}</div>}
        {view.body && <p className="book-card-summary lib-book-summary">{view.body}</p>}
      </div>

      <footer className="book-card-footer lib-book-footer">
        <span className="book-meta-inline lib-book-meta">
          {[view.pageCount, view.publisher, isAbout ? record.language : ''].filter(Boolean).join(' • ')}
        </span>
        <div className="book-card-actions lib-book-actions">
          {bookHref && <Link className="book-open-link lib-btn-primary" to={bookHref}><span>{t.details}</span><MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></Link>}
          {view.sourceUrl && (
            <a
              className="btn-download-book lib-btn-secondary"
              href={view.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              <MsIcon name={isAbout ? 'open_in_new' : 'download'} />
              <span>{t.downloadBook}</span>
            </a>
          )}
        </div>
      </footer>
    </article>
  );
}

/* ============================================================================
   Quote Card — NO numbering, NO details button, shows full quote + source +
   analysis + direct Copy/Share/Download Card actions
   ============================================================================ */

function QuoteCard({ record, lang, t }) {
  const view = adaptArchiveRecord(record, lang, 'quotes');
  const [actionMessage, setActionMessage] = useState('');

  const copyQuote = async () => {
    try {
      await navigator.clipboard.writeText(view.quoteText);
      setActionMessage(t.copied);
    } catch {
      setActionMessage(t.copyFailed);
    }
  };
  const shareQuote = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: view.title, text: view.quoteText });
        setActionMessage(t.shared);
      } catch (error) {
        if (error?.name !== 'AbortError') setActionMessage(t.shareFallback);
      }
    } else setActionMessage(t.shareFallback);
  };
  const saveQuoteCard = () => {
    try {
      downloadQuotationCard(view, lang);
      setActionMessage(t.downloaded);
    } catch {
      setActionMessage(lang === 'ar' ? 'تعذر إنشاء البطاقة في هذا المتصفح.' : 'Could not create card.');
    }
  };

  return (
    <article className="archive-card card-quote">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="card-top-row">
          <span className="record-category">{view.groupLabel || view.typeLabel}</span>
          {view.year && <span className="mono" style={{ color: 'var(--text-secondary)' }}>{view.year}</span>}
        </div>
        {view.title && view.title !== view.typeLabel && (
          <h3 style={{ fontSize: '17px', color: 'var(--text-accent)' }}>{view.title}</h3>
        )}
        <blockquote className="archive-quotation">{view.quoteText || view.title}</blockquote>
        {record.analysis && <p className="quote-card-analysis">{record.analysis}</p>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {(view.sourceBook || record.source_details) && (
          <div className="quote-card-source">
            <MsIcon name="menu_book" />
            <strong>{view.sourceBook || record.source_details}</strong>
          </div>
        )}
        <footer className="card-footer-actions">
          <div className="quote-actions" aria-label={lang === 'ar' ? 'إجراءات الاقتباس' : 'Quotation actions'}>
            <button className="btn btn-outline btn-sm" type="button" onClick={copyQuote}>
              <MsIcon name="content_copy" /><span>{t.copyQuote}</span>
            </button>
            <button className="btn btn-outline btn-sm" type="button" onClick={shareQuote}>
              <MsIcon name="share" /><span>{t.shareQuote}</span>
            </button>
            <button className="btn btn-gold btn-sm" type="button" onClick={saveQuoteCard}>
              <MsIcon name="download" /><span>{t.downloadCard}</span>
            </button>
          </div>
          {actionMessage && <p className="quote-action-status" role="status">{actionMessage}</p>}
        </footer>
      </div>
    </article>
  );
}

function formatArabicDate(isoDate, lang) {
  if (!isoDate) return '';
  try {
    const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-TN' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(parsed);
  } catch {
    return isoDate;
  }
}

function ArticleCard({ record, lang, t }) {
  const title = record.displayTitle || record.titleText || (typeof record.title === 'object' ? record.title?.ar : record.title) || '';
  const subtitle = record.displaySubtitle || '';
  const summary = record.cleanSummary || record.summaryText || '';
  const dateLabel = formatArabicDate(record.isoDate || record.date, lang);
  const sourceName = record.sourceName || '';
  const readTime = record.readingMinutes || 0;

  return (
    <article className="archive-card card-article">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className="card-top-row">
          <span className="article-source-badge">
            <MsIcon name="article" />
            <span>{sourceName || (lang === 'ar' ? 'مقال' : 'Article')}</span>
          </span>
          {dateLabel && <span className="mono" style={{ color: 'var(--text-secondary)' }}>{dateLabel}</span>}
        </div>
        <h3>
          <Link to={`/articles/${encodeURIComponent(record.id)}`} style={{ color: 'inherit' }}>
            {title}
          </Link>
        </h3>
        {subtitle && <div style={{ fontSize: '14px', color: 'var(--text-accent)', fontWeight: 500 }}>{subtitle}</div>}
        {summary && <p className="archive-summary">{summary}</p>}
      </div>

      <footer className="card-footer-actions">
        <Link className="inline-gold-link" to={`/articles/${encodeURIComponent(record.id)}`}>
          <span>{t.readArticle}</span>
          <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
        </Link>
        {readTime > 0 && (
          <span className="article-card-meta">
            <span>{readTime} {t.minRead}</span>
          </span>
        )}
      </footer>
    </article>
  );
}

function TestimonialCard({ record, featured = false, index = 1, lang = 'ar' }) {
  const name = record.contributorName || record.person_name || '';
  const role = record.contributorTitle || record.role_title || '';
  const quote = record.fullTestimonial || record.testimonial_quote || record.quoteExcerpt || '';
  return (
    <article className="testi-card" data-index={String(index).padStart(2, '0')}>
      <header className="testi-card-head">
        <span>{featured ? (lang === 'ar' ? '\u0634\u0647\u0627\u062f\u0629 \u0645\u062e\u062a\u0627\u0631\u0629' : 'Featured testimony') : (lang === 'ar' ? '\u0645\u0646 \u0627\u0644\u0634\u0647\u0627\u062f\u0627\u062a' : 'From the archive')}</span>
        <strong>{String(index).padStart(2, '0')}</strong>
      </header>
      <div className="testi-card-body">
        <div className="testi-card-mark" aria-hidden="true"><MsIcon name="format_quote" /></div>
        <blockquote>«{quote}»</blockquote>
      </div>
      <footer className="testi-card-author">
        <strong>{name}</strong>
        {role && <span>{role}</span>}
      </footer>
    </article>
  );
}

function RecordCard({ record, lang, t, pageKey, onOpen }) {
  const view = adaptArchiveRecord(record, lang, pageKey);
  if (view.kind === 'authoredBook' || view.kind === 'bookAbout') {
    return <BookMonographCard record={record} lang={lang} t={t} />;
  }
  if (view.kind === 'quote') {
    return <QuoteCard record={record} lang={lang} t={t} />;
  }
  if (view.kind === 'testimonial') {
    return <TestimonialCard record={record} />;
  }
  if (view.kind === 'achievement') {
    return <AchievementCard record={record} />;
  }
  if (view.kind === 'article' && record.id) {
    return <ArticleCard record={record} lang={lang} t={t} />;
  }
  const isPosition = view.kind === 'topicPosition';

  return (
    <article className={`archive-card card-${view.kind}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="card-top-row">
          <span className="record-category">{view.groupLabel || view.typeLabel}</span>
        </div>

        {view.image && (
          <img className="record-image" src={resolveAssetUrl(view.image)} alt={view.imageAlt} loading="lazy" referrerPolicy="no-referrer" />
        )}

        <h3>
          {isPosition && record.id ? (
            <Link to={`/positions/${encodeURIComponent(record.id)}`} style={{ color: 'inherit' }}>
              {view.title}
            </Link>
          ) : view.title}
        </h3>

        {view.body && view.kind !== 'video' && <p className="archive-summary">{view.body}</p>}

      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {view.metadata.length > 0 && (
          <dl className="archive-meta">
            {view.metadata.map((item, index) => (
              <div key={`${item.label}-${index}`}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <footer className="card-footer-actions">
          {isPosition && record.id ? (
            <Link className="inline-gold-link" to={`/positions/${encodeURIComponent(record.id)}`}>
              <span>{t.readArticle}</span>
              <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
            </Link>
          ) : (
            <button className="inline-gold-link" type="button" onClick={onOpen}>
              <span>{view.kind === 'video' || view.kind === 'supportiveVideo' ? (lang === 'ar' ? 'مشاهدة داخل التطبيق' : 'Watch in app') : t.details}</span>
              <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
            </button>
          )}
          {view.sourceUrl && view.kind !== 'video' && view.kind !== 'supportiveVideo' ? (
            <a className="inline-gold-link" href={view.sourceUrl} target="_blank" rel="noreferrer noopener">
              <MsIcon name="open_in_new" />
              <span>{view.sourceLabel}</span>
            </a>
          ) : null}
        </footer>
      </div>
    </article>
  );
}

function MediaVideoCard({ record, lang, onOpen }) {
  const category = MEDIA_CATEGORY_OPTIONS.find(([key]) => key === record.mediaCategoryKey);
  const date = record.publishedAt ? new Date(record.publishedAt).getFullYear() : '';
  return (
    <article className="media-video-card">
      <button className="media-video-poster" type="button" onClick={onOpen} aria-label={lang === 'ar' ? `تشغيل: ${record.title}` : `Play: ${record.title}`}>
        <img src={resolveAssetUrl(record.thumbnailUrl)} alt="" loading="lazy" referrerPolicy="no-referrer" />
        <span className="media-video-play"><MsIcon name="play_arrow" /></span>
      </button>
      <div className="media-video-copy">
        <div className="media-video-meta">
          <span>{category ? (lang === 'ar' ? category[1] : category[2]) : (lang === 'ar' ? 'مادة مرئية' : 'Video')}</span>
          {date && <time>{date}</time>}
        </div>
        <h3>{record.title}</h3>
        <button className="media-video-open" type="button" onClick={onOpen}>
          <span>{lang === 'ar' ? 'مشاهدة المادة' : 'Watch video'}</span>
          <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
        </button>
      </div>
    </article>
  );
}

function Pager({ meta, page, setPage, t }) {
  const totalPages = meta?.totalPages || 0;
  if (totalPages <= 1) return null;
  return (
    <nav className="pager" aria-label={t.resultCount}>
      <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t.previous}</button>
      <span>{page} / {totalPages}</span>
      <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>{t.next}</button>
    </nav>
  );
}

/* ============================================================================
   HOMEPAGE
   ============================================================================ */

function useCachedQuery(cacheKey, fetcher, { emptyData = null, attempt = 0 } = {}) {
  const [state, setState] = useState(() => {
    const cached = getCachedValue(cacheKey);
    if (cached) {
      return { status: 'success', data: cached.data ?? emptyData, meta: cached.meta ?? null, error: null };
    }
    return { status: 'loading', data: emptyData, meta: null, error: null };
  });

  useEffect(() => {
    const cachedEntry = getCachedEntry(cacheKey);
    if (cachedEntry) {
      setState({
        status: 'success',
        data: cachedEntry.value?.data ?? emptyData,
        meta: cachedEntry.value?.meta ?? null,
        error: null,
      });
      // Skip background network fetch if fresh and not manually retried
      if (cachedEntry.isFresh && attempt === 0) return undefined;
    } else {
      setState({ status: 'loading', data: emptyData, meta: null, error: null });
    }

    const controller = new AbortController();
    fetcher(controller.signal)
      .then((res) => {
        setState({ status: 'success', data: res.data ?? emptyData, meta: res.meta ?? null, error: null });
      })
      .catch((error) => {
        if (error.name !== 'AbortError' && !cachedEntry) {
          setState({ status: 'error', data: emptyData, meta: null, error });
        }
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, attempt]);

  return state;
}

function Home({ lang, t }) {
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const state = useCachedQuery('homepage', (signal) => getHomepage({ signal }), { emptyData: null, attempt });
  const [libraryTab, setLibraryTab] = useState('authored');
  const [featuredBookIndex, setFeaturedBookIndex] = useState(2);
  const [showAllAxes, setShowAllAxes] = useState(false);
  const [showAllEras, setShowAllEras] = useState(false);
  const [authoredShelf, setAuthoredShelf] = useState([]);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [spotlightVideo, setSpotlightVideo] = useState(null);
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [missionQuoteIndex, setMissionQuoteIndex] = useState(0);
  const bookShelfRef = useRef(null);
  const data = state.data || {};
  const stats = data.stats || {};
  const previewPhotos = data.featuredPhotos?.preview || [];
  const rotatingQuotes = data.featuredQuotes?.length ? data.featuredQuotes : (data.featuredQuote ? [data.featuredQuote] : []);
  const missionQuote = rotatingQuotes[missionQuoteIndex % Math.max(rotatingQuotes.length, 1)];
  const missionQuoteText = missionQuote?.quote_text || missionQuote?.quoteText || missionQuote?.text || (lang === 'ar' ? 'الفكر يكتسب معناه حين يلامس أسئلة الناس والواقع.' : 'Thought finds meaning when it engages with people and real life.');
  const featuredTestimonials = data.featuredTestimonials?.length
    ? [data.featuredTestimonial, ...data.featuredTestimonials.filter((record) => record.id !== data.featuredTestimonial?.id)].filter(Boolean)
    : data.featuredTestimonial ? [data.featuredTestimonial] : [];
  const featuredTestimonial = featuredTestimonials[testimonialIndex % Math.max(featuredTestimonials.length, 1)];
  const heroQuoteRecord = rotatingQuotes
    .map((record) => ({ record, text: record.quote_text || record.quoteText || record.text || '' }))
    .filter((item) => item.text.trim())
    .sort((a, b) => a.text.length - b.text.length)[0];
  const heroQuoteText = heroQuoteRecord?.text || '';
  const heroQuote = lang === 'ar'
    ? 'الأوطان لا تُبنى بالقهر، ولا تستقر بالظلم، وإنما تقوم على الشورى والعدل واحترام إرادة الناس'
    : heroQuoteText.length > 96 ? `${heroQuoteText.slice(0, 93).trimEnd()}…` : heroQuoteText;
  const biographyVideo = CURATED_YOUTUBE_RECORDS.find((record) => record.videoId === 'lR9BuwdUihc');
  const thoughtAxes = data.thoughtAxes || [];
  const timelineEras = data.timelineEras || [];
  const shownBooks = data.bibliographicHighlights || [];
  const shownArticles = data.recentArticles || [];
  useEffect(() => {
    if (featuredTestimonials.length < 2) return undefined;
    const timer = window.setInterval(() => setTestimonialIndex((index) => (index + 1) % featuredTestimonials.length), 3000);
    return () => window.clearInterval(timer);
  }, [featuredTestimonials.length]);
  useEffect(() => {
    if (rotatingQuotes.length < 2) return undefined;
    const timer = window.setInterval(() => setMissionQuoteIndex((index) => (index + 1) % rotatingQuotes.length), 8000);
    return () => window.clearInterval(timer);
  }, [rotatingQuotes.length]);
  useEffect(() => {
    let active = true;
    getPageContent('books', { page: 1, limit: 7 })
      .then((response) => {
        const list = response?.data?.authored?.data || [];
        if (active && Array.isArray(list) && list.length) setAuthoredShelf(list.slice(0, 7));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  const shelfBooks = useMemo(() => {
    const merged = [...authoredShelf];
    const seen = new Set(merged.map((book) => book.id));
    shownBooks.forEach((book) => { if (!seen.has(book.id)) merged.push(book); });
    return merged.slice(0, 7);
  }, [authoredShelf, shownBooks]);
  const selectedBookIndex = featuredBookIndex % Math.max(shelfBooks.length, 1);
  const previousSelectedBookIndexRef = useRef(selectedBookIndex);
  const visibleShelfBooks = shelfBooks;
  const featuredBook = shelfBooks[selectedBookIndex] || null;
  const featuredBookView = featuredBook ? adaptArchiveRecord(featuredBook, lang, 'books') : null;
  const userInitiatedFeaturedBookChangeRef = useRef(false);
  const selectFeaturedBook = (nextIndex) => {
    userInitiatedFeaturedBookChangeRef.current = true;
    setFeaturedBookIndex(nextIndex);
  };
  const moveFeaturedBook = (direction) => {
    if (shelfBooks.length > 1) selectFeaturedBook((current) => (current + direction + shelfBooks.length) % shelfBooks.length);
  };
  useEffect(() => {
    if (previousSelectedBookIndexRef.current === selectedBookIndex) return;
    previousSelectedBookIndexRef.current = selectedBookIndex;
    const userInitiatedChange = userInitiatedFeaturedBookChangeRef.current;
    userInitiatedFeaturedBookChangeRef.current = false;
    if (!userInitiatedChange) return;
    if (window.matchMedia('(max-width: 760px)').matches) return;
    bookShelfRef.current?.querySelector('.home-book-cover.active')?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [selectedBookIndex]);
  return (
    <>
      <section dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`home-hero-stage${lang === 'ar' ? ' is-rtl' : ''}`} id="hero">
        <div className="shell-inner home-hero-grid">
          <div className="home-hero-copy">
            <span className="home-hero-claim">{t.heroLine1}</span>
            <h1 className="home-hero-name">{lang === 'ar' ? 'الشيخ راشد الغنوشي' : 'Sheikh Rached Ghannouchi'}</h1>
            <p className="home-hero-intro">{t.heroIntro}</p>
            <div className="home-hero-actions">
              <Link className="home-hero-primary" to="/positions"><span>{lang === 'ar' ? 'استكشاف المشروع الإصلاحي' : 'Explore the intellectual project'}</span><MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></Link>
              <Link className="home-hero-secondary" to="/biography">{t.heroCtaPrimary}</Link>
            </div>
          </div>
          <div className="home-hero-portrait-col">
            <figure className="home-hero-portrait">
              <img src={homePortraitArchivePhoto} alt={lang === 'ar' ? 'صورة أرشيفية للشيخ راشد الغنوشي' : 'Archival portrait of Sheikh Rached Ghannouchi'} loading="eager" fetchPriority="high" decoding="async" />
              <figcaption>
                {heroQuote && <blockquote>«{heroQuote}»</blockquote>}
                <div className="home-hero-portrait-role">
                  <span>{lang === 'ar' ? 'صورة أرشيفية · 2017' : 'Archival portrait · 2017'}</span>
                </div>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
      <nav className="home-pillar-ribbon" aria-label={lang === 'ar' ? 'محاور المشروع الفكري' : 'Intellectual project themes'}>
        <div className="shell-inner home-pillar-track">
          {thoughtAxes.slice(0, 5).map((axis) => <Link key={axis.id} to={`/positions?category=${encodeURIComponent(axis.group)}`}>{axis.title}</Link>)}
        </div>
      </nav>

      <section className="home-mission-band">
        <div className="shell-inner home-mission-inner">
          <span className="home-mission-label">{lang === 'ar' ? 'من فكره' : 'From his thought'}</span>
          <blockquote key={missionQuote?.id || missionQuoteIndex} aria-live="polite">{missionQuoteText}</blockquote>
          <Link className="home-mission-link" to="/quotes">{lang === 'ar' ? 'اقرأ الاقتباسات' : 'Explore quotations'}<MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></Link>
          <div className="home-mission-stats">
            <Link to="/books"><strong>{stats.totalWrittenWorks ?? 0}</strong><span>{t.ribbonWrittenWorks}</span></Link>
            <Link to="/media"><strong>{stats.totalMedia ?? 0}</strong><span>{t.ribbonVideos}</span></Link>
            <Link to="/biography"><strong>{stats.timelineEvents ?? 0}</strong><span>{t.ribbonTimeline}</span></Link>
            <Link to="/media?tab=gallery"><strong>{stats.galleryPhotos ?? 0}</strong><span>{t.ribbonPhotos}</span></Link>
            <Link to="/quotes"><strong>{stats.quotes ?? 0}</strong><span>{t.ribbonQuotes}</span></Link>
          </div>
        </div>
      </section>



      {state.status === 'error' && (
        <div className="shell-inner" style={{ paddingBlock: '32px' }}>
          <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
        </div>
      )}

      {/* 1. Eight axes of the intellectual project */}
      <section className="band band-void home-project-section" id="intellectual-project">
        <div className="shell-inner">
          <div className="section-header">
            <div className="section-header-title">
              <span className="section-kicker">{`01 • ${t.atlasKicker}`}</span>
              <h2>{t.atlasTitle}</h2>
              <p className="home-section-intro">{lang === 'ar' ? 'خريطة معرفية شاملة توثق إسهامات الشيخ راشد الغنوشي في تجديد الفكر الإسلامي وتأصيل الدولة المدنية وحقوق الإنسان والمواطنة.' : 'A comprehensive map documenting his contributions to Islamic renewal, civil government, human rights, and citizenship.'}</p>
            </div>
            <Link className="section-more-link" to="/positions">
              <span>{t.atlasMore}</span>
              <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
            </Link>
          </div>

          {state.status === 'loading' ? (
            <RemoteState status="loading" t={t} />
          ) : (
            <div className="atlas-grid">
              {thoughtAxes.slice(0, 8).map((axis, idx) => (
                <button
                  key={axis.id}
                  type="button"
                  className={`atlas-tile${idx >= 3 ? (showAllAxes ? ' mobile-revealed-card' : ' mobile-collapsed-card') : ''}`}
                  onClick={() => navigate(`/positions?category=${encodeURIComponent(axis.group)}`)}
                >
                  <div className="atlas-tile-head">
                    <span className="atlas-tile-num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="atlas-tile-count">{axis.count} {t.topicsCountLabel}</span>
                  </div>
                  <div className="atlas-tile-body">
                    <h3>{axis.title}</h3>
                    <p>{axis.summary}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {thoughtAxes.length > 3 && <button className="home-mobile-expand" type="button" aria-expanded={showAllAxes} onClick={() => setShowAllAxes((shown) => !shown)}>{showAllAxes ? (lang === 'ar' ? 'عرض محاور أقل' : 'Show fewer themes') : (lang === 'ar' ? 'اكتشف باقي المحاور' : 'Discover the remaining themes')}</button>}
        </div>
      </section>

      {/* 4. Written Works Showcase (Authored Books / Articles / Studies About Him) */}
      <section className="band band-charcoal home-writings-section" id="writings">
        <div className="shell-inner">
          <div className="section-header">
            <div className="section-header-title">
              <span className="section-kicker">{`02 • ${t.libraryKicker} (${stats.totalWrittenWorks ?? stats.totalBooks ?? 0})`}</span>
              <h2><span className="home-library-title-desktop">{t.libraryTitle}</span><span className="home-library-title-mobile">{lang === 'ar' ? 'الكتب' : 'Books'}</span></h2>
              <p className="home-books-intro">{lang === 'ar' ? 'تعرّف إلى مختارات من مؤلفات الشيخ، وتصفّح الكتب للتعرّف إلى عناوينها وبياناتها.' : 'Explore a selection of the Sheikh’s books and browse their titles and available details.'}</p>
            </div>
            <div className="chip-row">
              <button type="button" className={`chip${libraryTab === 'authored' ? ' active' : ''}`} aria-pressed={libraryTab === 'authored'} onClick={() => setLibraryTab('authored')}>
                <span>{t.libraryTabAuthored}</span><span className="chip-count">({stats.booksAuthored ?? 0})</span>
              </button>
              <button type="button" className={`chip${libraryTab === 'articles' ? ' active' : ''}`} aria-pressed={libraryTab === 'articles'} onClick={() => setLibraryTab('articles')}>
                <span>{t.libraryTabArticles}</span><span className="chip-count">({stats.articles ?? 0})</span>
              </button>
              <button type="button" className={`chip${libraryTab === 'about' ? ' active' : ''}`} aria-pressed={libraryTab === 'about'} onClick={() => setLibraryTab('about')}>
                <span>{t.libraryTabAbout}</span><span className="chip-count">({stats.booksAbout ?? 0})</span>
              </button>
              <Link className="section-more-link" to={libraryTab === 'about' ? '/books?tab=about' : libraryTab === 'articles' ? '/books?tab=articles' : '/books'}>
                <span>{t.libraryAllLink}</span><MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
              </Link>
            </div>
          </div>

          {libraryTab === 'authored' && shelfBooks.length ? (
            <div className="home-books-showcase" aria-label={lang === 'ar' ? 'مختارات من مؤلفات الشيخ' : 'Selected books by the Sheikh'}>
              <article className="home-feature-book" aria-live="polite">
                <span className="home-feature-book-kicker">{lang === 'ar' ? 'كتاب مختار' : 'Featured book'} {featuredBookView?.year ? `· ${featuredBookView.year}` : ''}</span>
                <h3>{featuredBook?.id ? <Link to={`/books/${encodeURIComponent(featuredBook.id)}`}>{featuredBookView?.title}</Link> : featuredBookView?.title}</h3>
                <p>{featuredBookView?.body || (lang === 'ar' ? 'من أبرز مؤلفات الشيخ في قضايا الفكر والسياسة والمجتمع.' : 'A key work on intellectual, political, and social questions.')}</p>
                <div className="home-feature-book-meta"><span>{featuredBookView?.publisher || (lang === 'ar' ? 'راشد الغنوشي' : 'Rached Ghannouchi')}</span><span>{featuredBookView?.pageCount || ''}</span></div>
                <Link className="home-feature-book-link" to="/books">{t.libraryAllLink}<MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></Link>
                <div className="home-mobile-book-nav"><button type="button" onClick={() => moveFeaturedBook(-1)} aria-label={lang === 'ar' ? 'الكتاب السابق' : 'Previous book'}><MsIcon name={lang === 'ar' ? 'chevron_right' : 'chevron_left'} /></button><button type="button" onClick={() => moveFeaturedBook(1)} aria-label={lang === 'ar' ? 'الكتاب التالي' : 'Next book'}><MsIcon name={lang === 'ar' ? 'chevron_left' : 'chevron_right'} /></button></div>
              </article>
              <div className="home-book-shelf-panel">
                <div className="home-book-shelf" ref={bookShelfRef}>
                  {visibleShelfBooks.map((book, index) => {
                    const view = adaptArchiveRecord(book, lang, 'books');
                    const bookIndex = shelfBooks.indexOf(book);
                    const active = bookIndex === selectedBookIndex;
                    const image = resolveAssetUrl(view.image);
                    const previousBook = shelfBooks.length > 1 && bookIndex === (selectedBookIndex - 1 + shelfBooks.length) % shelfBooks.length;
                    const nextBook = shelfBooks.length > 1 && bookIndex === (selectedBookIndex + 1) % shelfBooks.length;
                    const neighbor = previousBook || nextBook;
                    return <button type="button" className={`home-book-cover${active ? ' active' : ''}${neighbor ? ' is-neighbor' : ''}${previousBook ? ' is-previous' : ''}${nextBook ? ' is-next' : ''}`} key={book.id || view.title} onClick={() => { if (!active) selectFeaturedBook(bookIndex); }} aria-label={view.title} aria-pressed={active}>
                      {image ? <img src={image} alt={view.imageAlt || view.title} loading="lazy" /> : <span className="home-book-cover-fallback">{view.title}</span>}
                      {view.year && <small>{view.year}</small>}
                    </button>;
                  })}
                </div>
                <div className="home-book-shelf-rule" aria-hidden="true" />
                <div className="home-book-shelf-controls">
                  <span>{lang === 'ar' ? 'من مكتبة الشيخ' : 'From the Sheikh’s library'}</span>
                  <div><button type="button" onClick={() => moveFeaturedBook(-1)} aria-label={lang === 'ar' ? 'الكتاب السابق' : 'Previous book'}><MsIcon name={lang === 'ar' ? 'chevron_right' : 'chevron_left'} /></button><button type="button" onClick={() => moveFeaturedBook(1)} aria-label={lang === 'ar' ? 'الكتاب التالي' : 'Next book'}><MsIcon name={lang === 'ar' ? 'chevron_left' : 'chevron_right'} /></button></div>
                </div>
              </div>
            </div>
          ) : libraryTab === 'authored' ? <div className="books-carousel-empty">{state.loading ? t.loading : t.emptyText}</div>
            : libraryTab === 'articles' ? <div className="record-grid">{shownArticles.slice(0, 6).map((article) => <ArticleCard key={article.id} record={article} lang={lang} t={t} />)}</div>
              : <div className="books-showcase-grid">{(data.booksAboutHighlights || []).slice(0, 6).map((book) => <BookMonographCard key={book.id} record={book} lang={lang} t={t} />)}</div>}
        </div>
      </section>

      {/* 5. Chronological Timeline Summary (6 Eras Grid) */}
      <section className="band band-void biography-band home-timeline-section" id="timeline">
        <div className="shell-inner">
          <div className="section-header">
            <div className="section-header-title">
              <span className="section-kicker">{`03 • ${t.timelineKicker}`}</span>
              <h2>{t.timelineTitle}</h2>
            </div>
            <Link className="section-more-link" to="/biography">
              <span>{t.timelineMore}</span>
              <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
            </Link>
          </div>

          <div className="eras-grid">
            {timelineEras.map((era, index) => (
              <Link key={era.key} className={`era-card${index >= 3 ? (showAllEras ? ' mobile-revealed-card' : ' mobile-collapsed-card') : ''}`} to={`/biography?phase=${encodeURIComponent(era.key)}`}>
                <div className="era-card-top">
                  <span className="era-range">{era.range}</span>
                  <span className="era-count">{era.count} {t.eventsLabel}</span>
                </div>
                <h3>{era.label}</h3>
                <p>{era.summary}</p>
              </Link>
            ))}
          </div>
          {timelineEras.length > 3 && <button className="home-mobile-expand" type="button" aria-expanded={showAllEras} onClick={() => setShowAllEras((shown) => !shown)}>{showAllEras ? (lang === 'ar' ? 'عرض محطات أقل' : 'Show fewer milestones') : (lang === 'ar' ? 'اكتشف باقي المحطات' : 'Discover the remaining milestones')}</button>}
        </div>
      </section>

      {/* 5. First-person video biography */}
      <section className="home-voices-band" id="video-biography">
        <div className="shell-inner">
          <article className="home-biography-feature">
            <button className="home-biography-video" type="button" onClick={() => setSpotlightVideo(biographyVideo)} aria-label={lang === 'ar' ? 'شاهد الشيخ يروي نشأته وسيرته' : 'Watch Sheikh Ghannouchi speak about his life'}>
              <img src={biographyVideo?.thumbnailUrl || ''} alt="" loading="lazy" />
              <span className="home-biography-play"><MsIcon name="play_arrow" /></span>
              <span className="home-biography-video-label">{lang === 'ar' ? 'من حديثه عن نشأته' : 'In his own words'}</span>
            </button>
            <div className="home-biography-copy">
              <span className="section-kicker">{lang === 'ar' ? 'سيرته بلسانه' : 'His life, in his own words'}</span>
              <h2>{lang === 'ar' ? 'من الحامة إلى بدايات التكوين' : 'From El Hamma to his early formation'}</h2>
              <p>{lang === 'ar' ? 'في الحلقة الأولى من «مراجعات»، يستعيد الشيخ نشأته ورحلته إلى مصر وسوريا، ويتحدث عن التحولات التي صاغت تجربته.' : 'In the first episode of “Revisions,” he recalls his upbringing and journey to Egypt and Syria, and the changes that shaped his life.'}</p>
              <div className="home-biography-actions">
                <button className="btn btn-gold" type="button" onClick={() => setSpotlightVideo(biographyVideo)}><MsIcon name="play_circle" /><span>{lang === 'ar' ? 'مشاهدة الحلقة' : 'Watch episode'}</span></button>
                <Link className="inline-gold-link" to="/biography">{t.timelineMore}<MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></Link>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 6. One rotating testimony on a quiet editorial surface */}
      <section id="testimonials" className="home-testimonials-band" aria-live="polite" aria-atomic="true">
        <div className="shell-inner home-testimonial-layout">
          <div className="home-testimonial-side">
            <span className="section-kicker">05 · {t.testimonialsKicker}</span>
            <h2>{lang === 'ar' ? 'شهادة واحدة في كل مرة' : 'One voice at a time'}</h2>
            <div className="home-testimonial-controls">
              <button type="button" onClick={() => setTestimonialIndex((index) => (index - 1 + featuredTestimonials.length) % Math.max(featuredTestimonials.length, 1))} aria-label={lang === 'ar' ? 'الشهادة السابقة' : 'Previous testimony'}><MsIcon name={lang === 'ar' ? 'chevron_right' : 'chevron_left'} /></button>
              <button type="button" onClick={() => setTestimonialIndex((index) => (index + 1) % Math.max(featuredTestimonials.length, 1))} aria-label={lang === 'ar' ? 'الشهادة التالية' : 'Next testimony'}><MsIcon name={lang === 'ar' ? 'chevron_left' : 'chevron_right'} /></button>
              <span>{String((testimonialIndex % Math.max(featuredTestimonials.length, 1)) + 1).padStart(2, '0')} / {String(featuredTestimonials.length).padStart(2, '0')}</span>
            </div>
            {featuredTestimonial && <div className="home-testimonial-author"><strong>{featuredTestimonial.person_name}</strong><span>{featuredTestimonial.role_title}</span></div>}
          </div>
          {featuredTestimonial && <blockquote className="home-testimonial-quote" key={featuredTestimonial.id || featuredTestimonial.person_name}>“{featuredTestimonial.testimonial_quote}”</blockquote>}
          <div className="home-testimonial-footer"><span>{lang === 'ar' ? 'تتبدّل الشهادة تلقائيًا كل ثلاث ثوانٍ' : 'A new testimony every three seconds'}</span><Link to="/testimonials">{t.testimonialsMore}<MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></Link></div>
        </div>
      </section>

      {/* 7. Authentic Archival Photo Gallery Preview */}
      {previewPhotos.length > 0 && (
        <section className="band band-void gallery-band" id="gallery">
          <div className="shell-inner">
            <div className="section-header">
              <div className="section-header-title">
                <span className="section-kicker">{`06 • ${t.galleryKicker} • ${stats.galleryPhotos ?? 0}`}</span>
                <h2>{t.galleryTitle}</h2>
              </div>
              <Link className="section-more-link" to="/media?tab=gallery">
                <span>{t.galleryMore} ({stats.galleryPhotos ?? 0})</span>
                <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
              </Link>
            </div>

            <div className="home-gallery-layout">
              {previewPhotos[0] && <button type="button" className="gallery-thumb home-gallery-feature" onClick={() => setLightboxPhoto(previewPhotos[0])}>
                <img src={resolveAssetUrl(previewPhotos[0].url)} alt={previewPhotos[0].description || previewPhotos[0].title} loading="lazy" />
                <div className="gallery-thumb-caption"><span className="gallery-thumb-description">{previewPhotos[0].description || previewPhotos[0].date}</span></div>
              </button>}
              <div className="home-gallery-secondary">
                {previewPhotos.slice(1, 5).map((photo) => (
                  <button key={photo.id} type="button" className="gallery-thumb" onClick={() => setLightboxPhoto(photo)}>
                    <img src={resolveAssetUrl(photo.url)} alt={photo.description || photo.title} loading="lazy" />
                    <div className="gallery-thumb-caption"><span className="gallery-thumb-description">{photo.description || photo.date}</span></div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {lightboxPhoto && (
        <PhotoLightbox photo={lightboxPhoto} lang={lang} onClose={() => setLightboxPhoto(null)} />
      )}
      {spotlightVideo && (
        <ArchiveDetailsDialog record={spotlightVideo} lang={lang} t={t} pageKey="media" onClose={() => setSpotlightVideo(null)} />
      )}
    </>
  );
}

/* ============================================================================
   DEDICATED INNER PAGES
   ============================================================================ */

function PageHero({ page, lang, subtitle, count, backgroundImages = [], backgroundImageUrl = '', backgroundImageMobileUrl = '', heroImage = null, showChrome = true, showIntro = true, centered = false, heroExtra = null, heroClassName = '' }) {
  return (
    <section className={`page-hero page-hero-${page?.key || 'default'} obsidian-grid-bg${backgroundImages.length || backgroundImageUrl ? ' page-hero-media' : ''}${heroImage ? ' page-hero-biography' : ''}${centered ? ' page-hero-centered' : ''}${heroClassName ? ` ${heroClassName}` : ''}`} data-watermark={page?.[lang] || t.title}>
      {backgroundImageUrl && (
        <div className="page-hero-media-backdrop page-hero-single-backdrop" aria-hidden="true">
          <picture>
            {backgroundImageMobileUrl && <source media="(max-width: 700px)" srcSet={resolveAssetUrl(backgroundImageMobileUrl)} />}
            <img className="page-hero-single-image" src={resolveAssetUrl(backgroundImageUrl)} alt="" />
          </picture>
        </div>
      )}
      {backgroundImages.length > 0 && (
        <div className="page-hero-media-backdrop" aria-hidden="true">
          <div className="page-hero-media-collage">
            {backgroundImages.map((image, index) => <img key={`${image.videoId || image.id || image.thumbnailUrl || image.url}-${index}`} src={resolveAssetUrl(image.thumbnailUrl || image.url)} alt="" loading={index < 6 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'} decoding="async" />)}
          </div>
        </div>
      )}
      {heroImage && <div className="page-hero-biography-image" style={{ '--biography-image': `url("${resolveAssetUrl(heroImage.url)}")` }} aria-hidden="true"><img src={resolveAssetUrl(heroImage.url)} alt="" /></div>}
      {showIntro && <div className="shell-inner">
        <div className={heroImage ? 'page-hero-content page-hero-biography-copy' : 'page-hero-content'}>
        {showChrome && <>
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">{pages[0][lang]}</Link>
          <span aria-hidden="true">/</span>
          <span>{page[lang]}</span>
        </nav>
        <div className="eyebrow-pill">
          <MsIcon name={page.msIcon || 'auto_stories'} />
          <span>{page[lang]}{count !== undefined ? ` • ${count}` : ''}</span>
        </div>
        </>}
        <h1>{page[lang]}</h1>
        {subtitle && <p className="page-hero-desc">{subtitle}</p>}
        {heroExtra}
        </div>
      </div>}
    </section>
  );
}

function AboutSitePage({ page, lang }) {
  const gallery = useCachedQuery(pageCacheKey('gallery', { page: 1, limit: 24 }), (signal) => getGallery({ page: 1, limit: 24, signal }), { emptyData: [] });
  const featuredPhoto = gallery.data?.[0];
  const isAr = lang === 'ar';
  const sections = isAr
    ? [
        ['/biography', 'مسيرة الشيخ', 'محطات حياته وفكره'],
        ['/books', 'المكتبة', 'كتبه ومؤلفاته'],
        ['/books?tab=articles', 'المقالات والدراسات', 'كتابات وبحوث منشورة'],
        ['/media', 'النتاج المرئي', 'محاضرات ولقاءات'],
        ['/positions', 'المواقف والإنجازات', 'آراؤه ومحطات العمل العام'],
        ['/media?tab=gallery', 'الأرشيف', 'صور ووثائق تاريخية'],
      ]
    : [
        ['/biography', 'Biography', 'Life and intellectual milestones'],
        ['/books', 'Library', 'Books and authored works'],
        ['/books?tab=articles', 'Articles and studies', 'Published writing and research'],
        ['/media', 'Media', 'Lectures and interviews'],
        ['/positions', 'Positions and achievements', 'Views and public life'],
        ['/media?tab=gallery', 'Archive', 'Historical images and documents'],
      ];

  const ribbonItems = isAr
    ? ['مبادرة شبابية مستقلة', 'لا تمثل الشيخ أو أي جهة رسمية', 'توثيق الإنتاج الفكري والسياسي', 'إتاحة المعرفة للباحثين والقراء']
    : ['Independent youth initiative', 'Unofficial & non-affiliated', 'Documenting thought & practice', 'Open access for readers & researchers'];

  return (
    <div className={`about-page${isAr ? ' is-rtl' : ''}`}>
      {/* 1. Midnight 2-Column Hero */}
      <header className="about-hero">
        <div className="shell-inner about-hero-grid">
          <div className="about-hero-copy">
            <div className="about-hero-badges">
              <span className="about-badge-gold">
                <span className="about-badge-dot" aria-hidden="true" />
                {isAr ? 'مبادرة موريتانية مستقلة' : 'An independent Mauritanian initiative'}
              </span>
              <span className="about-badge-meta">ABOUT / 01</span>
            </div>
            <h1>{isAr ? 'عن الموقع' : 'About'}</h1>
            <p className="about-hero-lead">
              {isAr
                ? 'عملٌ مستقل للتعريف براشد الغنوشي: فكره، ومسيرته، وما تركه من إنتاج.'
                : 'An independent introduction to Rached Ghannouchi: his thought, life, and work.'}
            </p>
            <div className="about-hero-actions">
              <a className="about-btn-primary" href="#about-origin">
                <span>{isAr ? 'تعرف على المبادرة' : 'About the initiative'}</span>
                <MsIcon name="arrow_downward" />
              </a>
              <a className="about-btn-secondary" href="#about-map">
                <span>{isAr ? 'دليل أقسام الموقع' : 'Directory of sections'}</span>
              </a>
            </div>
            <div className="about-hero-foot">
              <span>{isAr ? '01 تعريف • توثيق • إتاحة' : '01 Introduction • Documentation • Access'}</span>
              <span>{isAr ? 'موقع غير رسمي' : 'Unofficial website'}</span>
            </div>
          </div>

          <div className="about-hero-media">
            <figure className="about-hero-card">
              {featuredPhoto ? (
                <img
                  src={resolveAssetUrl(featuredPhoto.url)}
                  alt={featuredPhoto.description || featuredPhoto.title || (isAr ? 'من ذاكرة الأرشيف' : 'From the archive')}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
              ) : (
                <img src={homePortraitImage} alt={isAr ? 'راشد الغنوشي' : 'Rached Ghannouchi'} loading="eager" fetchPriority="high" decoding="async" />
              )}
              <figcaption>
                <strong>{isAr ? 'راشد الغنوشي' : 'Rached Ghannouchi'}</strong>
                <span className="about-hero-card-pill">{isAr ? 'من ذاكرة الأرشيف' : 'From the archive'}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </header>

      {/* 2. Mist-Light Horizontal Ribbon */}
      <div className="about-ribbon" aria-label={isAr ? 'مبادئ المبادرة' : 'Initiative principles'}>
        <div className="shell-inner about-ribbon-track">
          {ribbonItems.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>

      {/* 3. Light Surface Editorial Essay (01 & 02) */}
      <div className="about-essay-surface">
        <div className="shell-inner about-essay-container">
          <section className="about-essay-row" id="about-origin">
            <div className="about-essay-aside">
              <span className="about-essay-kicker">{isAr ? '01 • من نحن' : '01 • Who we are'}</span>
              <h2>{isAr ? 'هوية المبادرة' : 'Initiative identity'}</h2>
            </div>
            <div className="about-essay-main">
              <h3>{isAr ? 'شباب موريتانيون، جمعهم الاهتمام بفكره.' : 'Mauritanian youth, brought together by an interest in his thought.'}</h3>
              <p>{isAr ? 'أنشأنا هذا الموقع لنقرّب إنتاجه من القراء، ونجمع مواده المتفرقة في مكان يسهل الرجوع إليه.' : 'We created this website to bring his work closer to readers and gather scattered materials in one accessible place.'}</p>
              <div className="about-disclosure-pills">
                <span><i aria-hidden="true" />{isAr ? 'مبادرة مستقلة' : 'Independent initiative'}</span>
                <span><i aria-hidden="true" />{isAr ? 'لا تمثل الشيخ أو أي جهة رسمية' : 'Not affiliated with the Sheikh or an official body'}</span>
              </div>
            </div>
          </section>

          <section className="about-essay-row" id="about-thought">
            <div className="about-essay-aside">
              <span className="about-essay-kicker">{isAr ? '02 • لماذا نعرّف به؟' : '02 • Why introduce him?'}</span>
              <h2>{isAr ? 'الفكرة والواقع' : 'Thought & reality'}</h2>
            </div>
            <div className="about-essay-main">
              <h3>{isAr ? 'مفكرٌ جمع بين بناء الفكرة واختبارها في الواقع.' : 'A thinker who joined intellectual work with public experience.'}</h3>
              <p>{isAr ? 'تتصل كتاباته بالتجديد الإسلامي والديمقراطية والحريات، فيما امتدت تجربته إلى العمل العام والسياسي.' : 'His writing engages Islamic renewal, democracy, and freedoms, while his experience extended into public and political life.'}</p>
              <blockquote className="about-inline-quote">
                {isAr ? '«نحفظ فكره متاحاً للقراءة، ولا ندع المحنة تحاصر الأفكار.»' : '“Keeping his work available for readers, even in a time of hardship.”'}
              </blockquote>
            </div>
          </section>
        </div>
      </div>

      {/* 4. Deep Abyss Site Directory (03) */}
      <section className="about-directory" id="about-map">
        <div className="shell-inner">
          <div className="about-directory-head">
            <span className="about-directory-kicker">{isAr ? '03 • تصفّح الموقع' : '03 • Explore the website'}</span>
            <h2>{isAr ? 'لكل جانبٍ موضعه.' : 'A place for each part of the story.'}</h2>
            <p>{isAr ? 'دليل منظم يجمع أقسام الموقع الستة لتسهيل الوصول إلى السيرة، المؤلفات، والوثائق.' : 'An organized guide to all six sections of the archive for easy access to biography, works, and documents.'}</p>
          </div>
          <nav className="about-directory-grid" aria-label={isAr ? 'أقسام الموقع' : 'Website sections'}>
            {sections.map(([href, title, description], index) => (
              <Link key={href} to={href} className="about-directory-card">
                <div className="about-directory-card-info">
                  <span className="about-directory-num">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </div>
                </div>
                <MsIcon name={isAr ? 'arrow_back' : 'arrow_forward'} />
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* 5. Midnight Closing Manifesto Band */}
      <section className="about-closing">
        <div className="shell-inner about-closing-inner">
          <span className="about-closing-pill">{isAr ? 'لماذا الآن؟' : 'Why now?'}</span>
          <blockquote>
            {isAr
              ? '«في ظل سجن الشيخ، نتمسك بإتاحة فكره وإنتاجه؛ فالأفكار لا ينبغي أن تُحاصر.»'
              : '“While the Sheikh is imprisoned, we work to keep his thought and work accessible. Ideas should not be confined.”'}
          </blockquote>
          <div className="about-closing-actions">
            <Link className="about-btn-primary" to="/">
              <span>{isAr ? 'العودة إلى الصفحة الرئيسية' : 'Back to home'}</span>
              <MsIcon name={isAr ? 'arrow_back' : 'arrow_forward'} />
            </Link>
            <Link className="about-btn-secondary" to="/books">
              <span>{isAr ? 'تصفح المكتبة' : 'Browse library'}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function BiographyPage({ page, lang, t }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activePhase = searchParams.get('phase') || '';
  const [currentPage, setCurrentPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const taxonomyQuery = useCachedQuery('taxonomy', (signal) => getTaxonomy({ signal }), { emptyData: null });
  const homepageQuery = useCachedQuery('homepage', (signal) => getHomepage({ signal }), { emptyData: null });
  const taxonomy = taxonomyQuery.data;
  const stats = homepageQuery.data?.stats || {};
  const isAr = lang === 'ar';
  const bioFilters = activePhase ? { phase: activePhase } : {};
  const state = useCachedQuery(
    pageCacheKey('biography', { page: currentPage, limit: 100, filters: bioFilters }),
    (signal) => getPageContent('biography', { page: currentPage, limit: 100, filters: bioFilters, signal }),
    { emptyData: [], attempt },
  );

  const eras = taxonomy?.timelineEras || [];
  const totalMilestones = stats.timelineEvents ?? state.meta?.total ?? (state.data?.length || 0);
  const totalWritten = stats.totalWrittenWorks ?? stats.totalBooks ?? 0;

  const timelineGroups = useMemo(() => {
    const groupsByKey = new Map();
    for (const event of state.data || []) {
      const era = eras.find((item) => item.key === event.eraKey);
      const key = event.eraKey || event.phase || 'other';
      if (!groupsByKey.has(key)) {
        groupsByKey.set(key, {
          key,
          range: era?.range || '',
          label: era?.label || event.phase || (isAr ? 'محطات أخرى' : 'Other milestones'),
          summary: era?.summary || '',
          events: [],
        });
      }
      groupsByKey.get(key).events.push(event);
    }
    const order = new Map(eras.map((era, index) => [era.key, index]));
    return [...groupsByKey.values()].sort((a, b) => (order.get(a.key) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.key) ?? Number.MAX_SAFE_INTEGER));
  }, [eras, state.data, isAr]);

  const bandChunks = useMemo(() => {
    const chunks = [];
    for (let i = 0; i < timelineGroups.length; i += 2) {
      chunks.push({
        theme: Math.floor(i / 2) % 2 === 0 ? 'light' : 'dark',
        groups: timelineGroups.slice(i, i + 2),
      });
    }
    return chunks;
  }, [timelineGroups]);

  const selectEra = (key) => {
    setCurrentPage(1);
    if (key) setSearchParams({ phase: key });
    else setSearchParams({});
  };

  const getEventIcon = (ev) => {
    const eventText = `${ev.title || ''} ${ev.phase || ''} ${ev.details || ''}`.toLocaleLowerCase();
    if (/سجن|اعتقال|محاكم|حبس|prison|arrest|court/.test(eventText)) return 'gavel';
    if (/منفى|لندن|هجرة|exile|london/.test(eventText)) return 'flight_takeoff';
    if (/دستور|برلمان|رئاسة|انتخاب|constitution|parliament|president/.test(eventText)) return 'account_balance';
    if (/ثورة|انتفاض|revolution|uprising/.test(eventText)) return 'campaign';
    if (/جامعة|دراسة|تعليم|فلسف|study|education|philosoph/.test(eventText)) return 'school';
    if (/تأسيس|حركة|جماعة|found|movement|organization/.test(eventText)) return 'account_tree';
    if (/كتاب|تأليف|كتابة|مؤلف|book|writing/.test(eventText)) return 'edit_note';
    if (/نشأة|ولادة|حامة|طفولة|birth|childhood/.test(eventText)) return 'home';
    return 'event_note';
  };

  return (
    <div className={`bio-page${isAr ? ' is-rtl' : ''}`}>
      {/* 1. Centered Biography Hero + 3-Photo Triptych */}
      <header className="bio-hero bio-hero-triptych" id="bio-hero">
        <div className="shell-inner bio-triptych-inner">
          <div className="bio-triptych-head">
            <span className="bio-badge-gold">
              {isAr
                ? `1941 – الآن • ${totalMilestones} محطة تاريخية موثقة`
                : `1941 – Present • ${totalMilestones} documented milestones`}
            </span>
            <h1>{isAr ? 'مسيرة الشيخ راشد الغنوشي' : 'Biography of Sheikh Rached Ghannouchi'}</h1>
            <p className="bio-hero-lead">
              {isAr
                ? 'رحلة ستة عقود بين التكوين الفلسفي الزيتوني، وتأسيس الحركة الإصلاحية، وسنوات المنفى، وصولاً إلى التوافق الدستوري ورئاسة البرلمان.'
                : 'A six-decade journey from Zaytuna and philosophy studies through founding the reform movement and exile, to constitutional consensus and parliament.'}
            </p>
          </div>

          <div className="bio-triptych-grid">
            <figure className="bio-trip-card bio-trip-side">
              <img src={bioFormationArchiveImage} alt={isAr ? 'راشد الغنوشي في فترة الدراسة الجامعية، صورة أرشيفية من ستينيات القرن العشرين' : 'Archival photograph of Rached Ghannouchi during his university years in the 1960s'} loading="lazy" decoding="async" />
              <figcaption>
                <strong>{isAr ? 'التكوين الفلسفي' : 'Philosophical formation'}</strong>
                <span>1941–1968</span>
              </figcaption>
            </figure>

            <figure className="bio-trip-card bio-trip-center">
              <img src={bioExileArchiveImage} alt={isAr ? 'صورة أرشيفية للشيخ راشد الغنوشي في فترة التأسيس والمنفى' : 'Archival photograph of Sheikh Rached Ghannouchi during the movement-building and exile years'} loading="lazy" decoding="async" />
              <figcaption>
                <strong>{isAr ? 'التأسيس والمنفى' : 'Movement and exile'}</strong>
                <span>1969–2010</span>
              </figcaption>
            </figure>

            <figure className="bio-trip-card bio-trip-side">
              <img src={bioReturnArchiveImage} alt={isAr ? 'صورة أرشيفية لعودة حركة النهضة إلى الساحة السياسية عام 2011' : 'Archival photograph of the Ennahda movement returning to Tunisia’s political scene in 2011'} loading="lazy" decoding="async" />
              <figcaption>
                <strong>{isAr ? 'العودة والتوافق' : 'Return & consensus'}</strong>
                <span>2011–2018</span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* 2. Sleek Dark Era Filter Bar inside Hero bottom */}
        <div className="bio-filter-bar bio-filter-bar-dark" role="region" aria-label={isAr ? 'تصفية المحطات حسب المرحلة' : 'Filter timeline by era'}>
          <div className="shell-inner bio-filter-track bio-filter-track-dark">
            <button
              type="button"
              className={`bio-era-pill-dark${!activePhase ? ' is-active' : ''}`}
              aria-pressed={!activePhase}
              onClick={() => selectEra('')}
            >
              {isAr ? `كل المراحل (${eras.length || 6})` : `All eras (${eras.length || 6})`}
            </button>
            {eras.map((era) => {
              const shortLabel = isAr ? String(era.label || '').split(' ').slice(0, 2).join(' ') : era.label;
              return (
                <button
                  key={era.key}
                  type="button"
                  className={`bio-era-pill-dark${activePhase === era.key ? ' is-active' : ''}`}
                  aria-pressed={activePhase === era.key}
                  onClick={() => selectEra(era.key)}
                >
                  <span className="bio-era-pill-range">{era.range}</span>
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
          <label className="shell-inner bio-mobile-filter">
            <span>{isAr ? 'انتقل إلى مرحلة' : 'Jump to an era'}</span>
            <select value={activePhase} onChange={(event) => selectEra(event.target.value)}>
              <option value="">{isAr ? `كل المراحل (${eras.length || 6})` : `All eras (${eras.length || 6})`}</option>
              {eras.map((era) => {
                const shortLabel = isAr ? String(era.label || '').split(' ').slice(0, 2).join(' ') : era.label;
                return <option key={era.key} value={era.key}>{[era.range, shortLabel].filter(Boolean).join(' · ')}</option>;
              })}
            </select>
          </label>
        </div>
      </header>

      {/* 3. Loading / Error / Empty States */}
      {(state.status === 'loading' || state.status === 'error' || (state.status === 'success' && state.data.length === 0)) && (
        <div className="bio-band bio-band-light">
          <div className="shell-inner">
            <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
            {state.status === 'success' && state.data.length === 0 && <EmptyState t={t} />}
          </div>
        </div>
      )}

      {/* 4. Alternating Light / Midnight / Light Era Chapter Bands */}
      {state.status === 'success' && bandChunks.map((band, bandIdx) => (
        <section
          key={`bio-band-${bandIdx}`}
          className={`bio-band ${band.theme === 'light' ? 'bio-band-light' : 'bio-band-dark'}`}
        >
          <div className="shell-inner bio-band-inner">
            {band.groups.map((group) => (
              <div key={group.key} id={`era-${group.key}`} className="bio-chapter">
                <aside className="bio-chapter-aside">
                  {group.range && <span className="bio-chapter-range">{group.range}</span>}
                  <h2>{group.label}</h2>
                  <span className="bio-chapter-count">
                    {group.events.length} {isAr ? 'محطة موثقة' : 'documented milestones'}
                  </span>
                  {group.summary && <p>{group.summary}</p>}
                </aside>

                <div className="bio-chapter-events">
                  {group.events.map((ev) => (
                    <article key={ev.id} className="bio-milestone-card">
                      <span className="bio-milestone-icon" aria-hidden="true">
                        <MsIcon name={getEventIcon(ev)} />
                      </span>
                      <p>{ev.details}</p>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {state.meta?.totalPages > 1 && (
        <div className="bio-pager-wrap">
          <div className="shell-inner">
            <Pager meta={state.meta} page={currentPage} setPage={setCurrentPage} t={t} />
          </div>
        </div>
      )}

      {/* 5. Closing Navigation Band */}
      <section className="bio-closing">
        <div className="shell-inner bio-closing-inner">
          <span className="bio-closing-pill">{isAr ? 'استكمل القراءة' : 'Continue reading'}</span>
          <blockquote>
            {isAr
              ? '«التجربة الإنسانية والفكرية تكتمل حين تُوثَّق بدقة وتُتاح للأجيال القادمة.»'
              : '“Human and intellectual experience is fulfilled when documented accurately and shared with future generations.”'}
          </blockquote>
          <div className="bio-closing-actions">
            <Link className="about-btn-primary" to="/">
              <span>{isAr ? 'العودة إلى الصفحة الرئيسية' : 'Back to home'}</span>
              <MsIcon name={isAr ? 'arrow_back' : 'arrow_forward'} />
            </Link>
            <Link className="about-btn-secondary" to="/books">
              <span>{isAr ? `تصفح الإنتاج الكتابي${totalWritten ? ` (${totalWritten})` : ''}` : `Browse written works${totalWritten ? ` (${totalWritten})` : ''}`}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function BooksPage({ page, lang, t }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = tabParam === 'about' ? 'about' : tabParam === 'articles' ? 'articles' : 'authored';
  const [category, setCategory] = useState('');
  const [articleYear, setArticleYear] = useState('');
  const [articleQuery, setArticleQuery] = useState('');
  const [articlePage, setArticlePage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const isAr = lang === 'ar';

  const taxonomyQuery = useCachedQuery('taxonomy', (signal) => getTaxonomy({ signal }), { emptyData: null });
  const taxonomy = taxonomyQuery.data;

  const bookFilters = activeTab === 'authored' && category ? { category } : {};
  const state = useCachedQuery(
    pageCacheKey('books', { page: 1, limit: 100, filters: bookFilters }),
    (signal) => getPageContent('books', { page: 1, limit: 100, filters: bookFilters, signal }),
    { emptyData: null, attempt },
  );

  const articleFilters = {};
  if (articleYear) articleFilters.year = articleYear;
  if (articleQuery.trim()) articleFilters.q = articleQuery.trim();
  const articlesState = useCachedQuery(
    pageCacheKey('articles', { page: articlePage, limit: 24, filters: articleFilters }),
    (signal) => getPageContent('articles', { page: articlePage, limit: 24, filters: articleFilters, signal }),
    { emptyData: [], attempt },
  );

  const baseBooksCache = getCachedValue(pageCacheKey('books', { page: 1, limit: 100 }))?.data;
  const baseArticlesCache = getCachedValue(pageCacheKey('articles', { page: 1, limit: 24 }))?.meta;
  const [totals, setTotals] = useState(() => ({
    authored: baseBooksCache?.authored?.meta?.total ?? baseBooksCache?.authored?.data?.length ?? 0,
    about: baseBooksCache?.about?.meta?.total ?? baseBooksCache?.about?.data?.length ?? 0,
    articles: baseArticlesCache?.total ?? 0,
  }));

  useEffect(() => {
    setTotals((prev) => ({
      authored: (!category && (state.data?.authored?.meta?.total ?? state.data?.authored?.data?.length)) || prev.authored,
      about: (!category && (state.data?.about?.meta?.total ?? state.data?.about?.data?.length)) || prev.about,
      articles: (!articleYear && !articleQuery.trim() && articlesState.meta?.total) || prev.articles,
    }));
  }, [category, articleYear, articleQuery, state.data, articlesState.meta]);

  const authored = state.data?.authored?.data || [];
  const aboutRaw = state.data?.about?.data || [];
  const about = activeTab === 'about' && category
    ? aboutRaw.filter((b) => String(b.cleanCategory || b.category || '').includes(category))
    : aboutRaw;
  const shown = activeTab === 'authored' ? authored : about;
  const categories = activeTab === 'authored' ? (taxonomy?.booksByCategories || []) : (taxonomy?.booksAboutCategories || []);
  const articleYears = taxonomy?.articleYears || [];
  const authoredCount = totals.authored || authored.length;
  const aboutCount = totals.about || aboutRaw.length;
  const articlesCount = totals.articles;
  const totalWritten = authoredCount + aboutCount + articlesCount;
  const resultsCount = activeTab === 'articles'
    ? articlesState.meta?.total ?? articlesCount
    : category ? shown.length : activeTab === 'authored' ? authoredCount : aboutCount;

  const mosaicBooks = useMemo(() => {
    const source = baseBooksCache?.authored?.data?.length ? baseBooksCache.authored.data : authored;
    if (source.length >= 6) return source.slice(0, 6);
    const placeholders = [
      { id: 'm1', year: '1993', title: 'الحريات العامة في الدولة الإسلامية' },
      { id: 'm2', year: '2000', title: 'الحركة الإسلامية ومسألة التغيير' },
      { id: 'm3', year: '1999', title: 'مقاربات في العلمانية والمجتمع المدني' },
      { id: 'm4', year: '2011', title: 'من تجربة الحركة الإسلامية في تونس' },
      { id: 'm5', year: '1989', title: 'القدر عند ابن تيمية' },
      { id: 'm6', year: '2012', title: 'الديمقراطية وحقوق الإنسان في الإسلام' },
    ];
    return [...source, ...placeholders].slice(0, 6);
  }, [baseBooksCache, authored]);

  const switchTab = (tab) => {
    setCategory('');
    setArticleYear('');
    setArticleQuery('');
    setArticlePage(1);
    setSearchParams(tab === 'authored' ? {} : { tab });
  };

  const catalogTitle = activeTab === 'authored'
    ? (isAr ? 'خزانة المؤلفات الكاملة' : 'Complete Authored Library')
    : activeTab === 'articles'
      ? (isAr ? 'أرشيف المقالات المنشورة' : 'Published Articles Archive')
      : (isAr ? 'كتب ودراسات أكاديمية عنه' : 'Books & Academic Studies About Him');

  const catalogDesc = activeTab === 'authored'
    ? (isAr ? 'بطاقات تعريفية موثقة بالطبعات والناشرين، مع إتاحة القراءة التفصيلية والتنزيل المباشر بصيغة رقمية.' : 'Documented cards with editions and publishers, full details, and direct digital downloads.')
    : activeTab === 'articles'
      ? (isAr ? 'مقالات فكرية وسياسية منشورة كاملةً في صفحة قراءة مخصّصة، مع التصفية حسب السنة والبحث النصي.' : 'Full published intellectual and political essays in a dedicated reader with year filter and search.')
      : (isAr ? 'مراجع أكاديمية، أطروحات، ودراسات مقارنة تتناول مشروع الشيخ راشد الغنوشي الفكري وتجربته السياسية.' : 'Academic references, theses, and comparative studies examining his thought and political journey.');

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className={`lib-page${isAr ? ' is-rtl' : ''}`}>
      {/* 1. Book-Cover Mosaic Hero + Centered Frosted Library Card */}
      <header className="lib-hero" id="writings-hero">
        <div className="shell-inner lib-mosaic" aria-hidden="true">
          {mosaicBooks.map((b, idx) => {
            const v = adaptArchiveRecord(b, lang, 'books');
            const img = resolveAssetUrl(v.image);
            return (
              <div key={b.id || idx} className={`lib-mosaic-tile${idx % 2 === 1 ? ' is-offset' : ''}`}>
                {img ? (
                  <img src={img} alt="" loading="lazy" />
                ) : (
                  <>
                    <span className={idx % 2 === 0 ? 'is-gold' : 'is-ice'}>{v.year || b.year || ''}</span>
                    <strong>{v.title || b.title || ''}</strong>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="lib-hero-card-wrap">
          <div className="lib-hero-card">
            <span className="lib-hero-badge">
              <MsIcon name="auto_stories" />
              <span>{isAr ? `الأرشيف المقروء • ${totalWritten || 0} مادة موثقة` : `Written Archive • ${totalWritten || 0} documented works`}</span>
            </span>

            <h1>{isAr ? 'الإنتاج الكتابي' : 'Written Works'}</h1>

            <p className="lib-hero-lead">
              {isAr
                ? 'الإنتاج الكتابي الكامل للأستاذ راشد الغنوشي: مؤلفاته بأغلفتها الحقيقية، ومقالاته المنشورة كاملةً في صفحة قراءة مخصّصة، إضافةً إلى الكتب والدراسات الأكاديمية عنه.'
                : 'Complete written works: authored books with original covers, full published opinion articles in a dedicated reader, and books and studies about him.'}
            </p>

            <div className="lib-cat-tabs" role="tablist" aria-label={isAr ? 'تصنيف الإنتاج الكتابي' : 'Written works sections'}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'authored'}
                className={`lib-cat-tab${activeTab === 'authored' ? ' is-active' : ''}`}
                onClick={() => switchTab('authored')}
              >
                <span>{t.libraryTabAuthored}</span>
                <span className="lib-cat-count">{authoredCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'articles'}
                className={`lib-cat-tab${activeTab === 'articles' ? ' is-active' : ''}`}
                onClick={() => switchTab('articles')}
              >
                <span>{t.libraryTabArticles}</span>
                <span className="lib-cat-count">{articlesCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'about'}
                className={`lib-cat-tab${activeTab === 'about' ? ' is-active' : ''}`}
                onClick={() => switchTab('about')}
              >
                <span>{t.libraryTabAbout}</span>
                <span className="lib-cat-count">{aboutCount}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Mist-Light Topic Filter Ribbon */}
      {(activeTab === 'articles' || categories.length > 0) && (
        <section className="lib-filter-ribbon" aria-label={isAr ? 'تصفية حسب الموضوع الفكري' : 'Filter by topic'}>
          <div className="shell-inner lib-filter-inner">
            {activeTab === 'articles' ? (
              <div className="lib-articles-controls">
                <div className="lib-search-pill">
                  <MsIcon name="search" />
                  <input
                    type="search"
                    value={articleQuery}
                    placeholder={isAr ? 'ابحث في عناوين المقالات ومحتواها…' : 'Search article titles and text…'}
                    onChange={(e) => { setArticleQuery(e.target.value); setArticlePage(1); }}
                  />
                  {(articleQuery || articleYear) && (
                    <button
                      type="button"
                      className="lib-clear-btn"
                      onClick={() => { setArticleQuery(''); setArticleYear(''); setArticlePage(1); }}
                    >
                      {t.clear}
                    </button>
                  )}
                </div>
                {articleYears.length > 0 && (
                  <div className="lib-topic-list">
                    <span className="lib-topic-label">{isAr ? 'السنة:' : 'Year:'}</span>
                    <button
                      type="button"
                      className={`lib-topic-pill${!articleYear ? ' is-active' : ''}`}
                      aria-pressed={!articleYear}
                      onClick={() => { setArticleYear(''); setArticlePage(1); }}
                    >
                      {t.all}
                    </button>
                    {articleYears.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        className={`lib-topic-pill${articleYear === yr ? ' is-active' : ''}`}
                        aria-pressed={articleYear === yr}
                        onClick={() => { setArticleYear(yr); setArticlePage(1); }}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
              <div className="lib-topic-list">
                <span className="lib-topic-label">{isAr ? 'التصنيف الموضوعي:' : 'Topic:'}</span>
                <button
                  type="button"
                  className={`lib-topic-pill${!category ? ' is-active' : ''}`}
                  aria-pressed={!category}
                  onClick={() => setCategory('')}
                >
                  {t.all}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`lib-topic-pill${category === cat ? ' is-active' : ''}`}
                    aria-pressed={category === cat}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <label className="lib-mobile-topic-select">
                <span>{isAr ? 'تصفية حسب التصنيف' : 'Filter by topic'}</span>
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="">{t.all}</option>
                  {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </label>
              </>
            )}
          </div>
        </section>
      )}

      {/* 3. Curated Editorial Library Catalog (Light Surface) */}
      <section className="lib-catalog" id="catalog">
        <div className="shell-inner">
          <div className="lib-catalog-header">
            <div className="lib-catalog-titles">
              <span className="lib-catalog-eyebrow">
                {activeTab === 'authored' ? t.libraryTabAuthored : activeTab === 'articles' ? t.libraryTabArticles : t.libraryTabAbout} • {resultsCount} {isAr ? 'مادة' : 'items'}
              </span>
              <h2>{catalogTitle}</h2>
            </div>
            <p className="lib-catalog-desc">{catalogDesc}</p>
          </div>

          {activeTab === 'articles' ? (
            <>
              <RemoteState status={articlesState.status} error={articlesState.error} retry={() => setAttempt((c) => c + 1)} t={t} />
              {articlesState.status === 'success' && articlesState.data.length === 0 && <EmptyState t={t} />}
              {articlesState.status === 'success' && articlesState.data.length > 0 && (
                <>
                  <div className="lib-articles-grid">
                    {articlesState.data.map((article) => (
                      <ArticleCard key={article.id} record={article} lang={lang} t={t} />
                    ))}
                  </div>
                  <Pager meta={articlesState.meta} page={articlePage} setPage={setArticlePage} t={t} />
                </>
              )}
            </>
          ) : (
            <>
              <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
              {state.status === 'success' && shown.length === 0 && <EmptyState t={t} />}
              {state.status === 'success' && shown.length > 0 && (
                <div className={activeTab === 'authored' ? 'lib-books-grid' : 'lib-studies-grid'}>
                  {shown.map((book) => (
                    <BookMonographCard key={book.id} record={book} lang={lang} t={t} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
   Dedicated Article Reader Page (/articles/:id)
   ============================================================================ */

function ArticleReaderPage({ lang, t }) {
  const { id } = useParams();
  const [attempt, setAttempt] = useState(0);
  const state = useCachedQuery(`article:${id}`, (signal) => getArticleById(id, { signal }), { emptyData: null, attempt });
  const isAr = lang === 'ar';

  const item = state.data?.item;
  const prev = state.data?.prev;
  const next = state.data?.next;
  const related = state.data?.related || [];
  const booksPage = pages.find((p) => p.key === 'books');
  const dateLabel = formatArabicDate(item?.date, lang);

  return (
    <div className={`detail-page${isAr ? ' is-rtl' : ''}`}>
      {/* 1. Midnight Header & 4-Cell Metadata Strip */}
      <header className="detail-hero">
        <div className="shell-inner detail-hero-inner">
          <div className="detail-topbar">
            <nav className="detail-breadcrumb" aria-label={isAr ? 'مسار التصفح' : 'Breadcrumb'}>
              <Link to="/">{pages[0][lang]}</Link>
              <span aria-hidden="true">/</span>
              <Link to="/books?tab=articles">{booksPage[lang]}</Link>
              <span aria-hidden="true">/</span>
              <span className="is-current">{item?.title || t.libraryTabArticles}</span>
            </nav>
            <Link className="detail-back-pill" to="/books?tab=articles">
              <MsIcon name={isAr ? 'arrow_forward' : 'arrow_back'} />
              <span>{t.backToArticles}</span>
            </Link>
          </div>

          {item && (
            <>
              <div className="detail-title-group">
                <span className="detail-gold-badge">
                  {item.sourceName || t.libraryTabArticles}
                </span>
                <h1>{item.title}</h1>
                {item.subtitle && <p className="detail-subtitle">{item.subtitle}</p>}
              </div>

              <div className="detail-meta-grid">
                <div className="detail-meta-card">
                  <span>{isAr ? 'الكاتب' : 'Author'}</span>
                  <strong>{isAr ? 'راشد الغنوشي' : 'Rached Ghannouchi'}</strong>
                </div>
                {dateLabel && (
                  <div className="detail-meta-card">
                    <span>{isAr ? 'تاريخ النشر' : 'Published'}</span>
                    <strong>{dateLabel}</strong>
                  </div>
                )}
                {item.readingMinutes > 0 && (
                  <div className="detail-meta-card">
                    <span>{isAr ? 'مدة القراءة' : 'Reading time'}</span>
                    <strong>{item.readingMinutes} {t.minRead}</strong>
                  </div>
                )}
                {item.sourceName && (
                  <div className="detail-meta-card">
                    <span>{isAr ? 'المصدر / المنبر' : 'Source'}</span>
                    <strong>{item.sourceName}</strong>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {/* 2. Curved Light Reading Surface */}
      <section className="detail-surface">
        <div className="shell-inner detail-reader-inner">
          {state.status !== 'success' && (
            <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
          )}

          {state.status === 'success' && item && (
            <>
              <article className="detail-reader-card">
                {item.featuredImageUrl && (
                  <img className="detail-reader-img" src={item.featuredImageUrl} alt={item.title} loading="lazy" />
                )}

                <div className="detail-reader-prose">
                  {(item.blocks || []).map((block, idx) => {
                    if (block.type === 'quote') {
                      return <blockquote key={idx} className="detail-pullquote">{block.text}</blockquote>;
                    }
                    if (block.type === 'heading') {
                      return <h2 key={idx} className="detail-prose-heading">{block.text}</h2>;
                    }
                    return <p key={idx}>{block.text}</p>;
                  })}
                </div>

                <footer className="detail-reader-footer">
                  <span className="detail-reader-source">
                    <MsIcon name="menu_book" />
                    <span>{[item.sourceName, dateLabel].filter(Boolean).join(' • ')}</span>
                  </span>
                  <div className="detail-reader-actions">
                    {item.pdfUrl && (
                      <a className="lib-btn-primary" href={item.pdfUrl} target="_blank" rel="noreferrer noopener">
                        <MsIcon name="download" /><span>{t.downloadBook}</span>
                      </a>
                    )}
                    {item.sourceUrl && (
                      <a className="lib-btn-secondary" href={item.sourceUrl} target="_blank" rel="noreferrer noopener">
                        <MsIcon name="open_in_new" /><span>{t.originalSource}</span>
                      </a>
                    )}
                  </div>
                </footer>
              </article>

              {(prev || next) && (
                <div className="detail-nav-pair">
                  {prev ? (
                    <Link className="detail-nav-card" to={`/articles/${encodeURIComponent(prev.id)}`}>
                      <small><MsIcon name={isAr ? 'arrow_forward' : 'arrow_back'} /><span>{t.prevArticle}</span></small>
                      <strong>{prev.title}</strong>
                    </Link>
                  ) : <div />}
                  {next && (
                    <Link className="detail-nav-card" to={`/articles/${encodeURIComponent(next.id)}`}>
                      <small><span>{t.nextArticle}</span><MsIcon name={isAr ? 'arrow_back' : 'arrow_forward'} /></small>
                      <strong>{next.title}</strong>
                    </Link>
                  )}
                </div>
              )}

              {related.length > 0 && (
                <div className="detail-related-block">
                  <div className="detail-section-head">
                    <span>{t.libraryTabArticles}</span>
                    <h2>{t.relatedArticlesTitle}</h2>
                  </div>
                  <div className="lib-articles-grid is-cols-2">
                    {related.map((other) => (
                      <article key={other.id} className="lib-article-card">
                        <div className="lib-article-body">
                          <span className="lib-article-kicker">
                            {[other.sourceName || t.libraryTabArticles, other.date ? formatArabicDate(other.date, lang) : ''].filter(Boolean).join(' • ')}
                          </span>
                          <h3><Link to={`/articles/${encodeURIComponent(other.id)}`}>{other.title}</Link></h3>
                          {other.summary && <p>{other.summary}</p>}
                        </div>
                        <footer className="lib-article-footer">
                          <Link className="lib-article-link" to={`/articles/${encodeURIComponent(other.id)}`}>
                            <span>{t.readArticle}</span>
                            <MsIcon name={isAr ? 'arrow_back' : 'arrow_forward'} />
                          </Link>
                        </footer>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function MediaPage({ page, lang, t }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab') || 'all';
  const activeTab = requestedTab === 'gallery' || requestedTab === 'archive' ? requestedTab : 'all';
  const urlQuery = searchParams.get('q') || '';
  const [typeFilter, setTypeFilter] = useState('');
  const [queryFilter, setQueryFilter] = useState(urlQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const isAr = lang === 'ar';

  useEffect(() => {
    setQueryFilter(urlQuery);
  }, [urlQuery]);

  const mediaSource = CURATED_YOUTUBE_RECORDS;
  const filteredMedia = useMemo(() => mediaSource.filter((record) => {
    if (typeFilter && record.mediaCategoryKey !== typeFilter) return false;
    const needle = queryFilter.trim().toLocaleLowerCase();
    if (needle && !`${record.title || ''} ${record.description || ''}`.toLocaleLowerCase().includes(needle)) return false;
    return true;
  }), [mediaSource, typeFilter, queryFilter]);
  const mediaPageMeta = { total: filteredMedia.length, totalPages: Math.ceil(filteredMedia.length / 24) };
  const mediaPageData = filteredMedia.slice((currentPage - 1) * 24, currentPage * 24);
  const mediaStatus = 'success';
  const mediaError = null;
  const galleryState = useCachedQuery(
    pageCacheKey('gallery', { page: currentPage, limit: 24 }),
    (signal) => getGallery({ page: currentPage, limit: 24, signal }),
    { emptyData: [], attempt },
  );

  const mosaicItems = useMemo(() => {
    const source = activeTab === 'gallery' ? (galleryState.data || []) : mediaSource;
    return source.slice(0, 6);
  }, [activeTab, galleryState.data, mediaSource]);

  const photoTotal = galleryState.meta?.total ?? 77;

  const switchTab = (tab) => {
    setCurrentPage(1);
    setTypeFilter('');
    setQueryFilter('');
    setSearchParams(tab === 'all' ? {} : { tab });
  };

  return (
    <div className={`vid-page${isAr ? ' is-rtl' : ''}`}>
      {/* 1. Visual Mosaic Hero + Frosted Centered Card */}
      <header className="vid-hero" id="media-hero">
        <div className="shell-inner vid-mosaic" aria-hidden="true">
          {mosaicItems.map((item, idx) => (
            <div key={item.videoId || item.id || idx} className="vid-mosaic-tile">
              <img
                src={resolveAssetUrl(item.thumbnailUrl || item.url)}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            </div>
          ))}
        </div>

        <div className="vid-hero-card-wrap">
          <div className="vid-hero-card">
            <span className="vid-hero-badge">
              <MsIcon name="video_library" />
              <span>{isAr ? 'الأرشيف السمعي البصري الموثق' : 'Documented Audiovisual Archive'}</span>
            </span>

            <h1>{isAr ? 'النتاج المرئي' : 'Media & Talks'}</h1>

            <p className="vid-hero-lead">
              {isAr
                ? 'المقابلات التلفزيونية، التصريحات، المؤتمرات والندوات الفكرية، ومعرض الصور الموثقة.'
                : 'Television interviews, public statements, academic lectures, and documented photographs.'}
            </p>
          </div>
        </div>
      </header>

      {/* 2. White Rounded-3xl Filter & Search Control Bar */}
      <section className="vid-controls-band" aria-label={isAr ? 'أدوات تصفية المواد المرئية' : 'Media filter controls'}>
        <div className="shell-inner">
          <div className="vid-control-bar">
            <div className="vid-tabs" role="tablist" aria-label={isAr ? 'نوع المادة' : 'Media type'}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                className={`vid-tab${activeTab === 'all' ? ' is-active' : ''}`}
                onClick={() => switchTab('all')}
              >
                {isAr ? 'كل المواد المرئية' : 'All Videos'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'archive'}
                className={`vid-tab${activeTab === 'archive' ? ' is-active' : ''}`}
                onClick={() => switchTab('archive')}
              >
                <MsIcon name="smart_display" />
                <span>{isAr ? 'المواد المرئية' : 'Recorded media'}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'gallery'}
                className={`vid-tab${activeTab === 'gallery' ? ' is-active' : ''}`}
                onClick={() => switchTab('gallery')}
              >
                <MsIcon name="photo_library" />
                <span>{isAr ? `معرض الصور (${photoTotal})` : `Photo Gallery (${photoTotal})`}</span>
              </button>
            </div>

            {activeTab !== 'gallery' && (
              <div className="vid-filters">
                <div className="vid-search-wrap">
                  <MsIcon name="search" />
                  <input
                    type="search"
                    value={queryFilter}
                    placeholder={isAr ? 'ابحث في عنوان المادة المرئية...' : 'Search media title...'}
                    onChange={(e) => { setQueryFilter(e.target.value); setCurrentPage(1); }}
                  />
                </div>

                <select
                  className="vid-select"
                  value={typeFilter}
                  aria-label={isAr ? 'تصفية حسب التصنيف' : 'Filter by category'}
                  onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }}
                >
                  <option value="">{isAr ? 'كل التصنيفات' : 'All categories'}</option>
                  {MEDIA_CATEGORY_OPTIONS.map(([key, ar, en]) => (
                    <option key={key} value={key}>{isAr ? ar : en}</option>
                  ))}
                </select>

                {(typeFilter || queryFilter) && (
                  <button
                    type="button"
                    className="vid-clear-btn"
                    onClick={() => { setTypeFilter(''); setQueryFilter(''); setSearchParams({}); }}
                  >
                    {t.clear}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Midnight Cinema Grid (Videos / Photo Gallery) */}
      <section className="vid-grid-band" id="media-grid-section">
        <div className="shell-inner">
          {activeTab === 'gallery' ? (
            <>
              <RemoteState status={galleryState.status} error={galleryState.error} retry={() => setAttempt((c) => c + 1)} t={t} />
              {galleryState.status === 'success' && (
                <>
                  <div className="vid-photos-grid">
                    {galleryState.data.map((photo) => (
                      <button key={photo.id} type="button" className="vid-photo-card" onClick={() => setLightboxPhoto(photo)}>
                        <img src={resolveAssetUrl(photo.url)} alt={photo.description || photo.title} loading="lazy" />
                        <div className="vid-photo-caption">
                          {photo.date && <strong>{photo.date}</strong>}
                          <span>{photo.description || photo.title}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <Pager meta={galleryState.meta} page={currentPage} setPage={setCurrentPage} t={t} />
                </>
              )}
            </>
          ) : (
            <>
              <RemoteState status={mediaStatus} error={mediaError} retry={() => setAttempt((c) => c + 1)} t={t} />
              {mediaStatus === 'success' && mediaPageData.length === 0 && <EmptyState t={t} />}
              {mediaStatus === 'success' && mediaPageData.length > 0 && (
                <>
                  <div className="vid-cards-grid">
                    {mediaPageData.map((item) => (
                      <MediaVideoCard key={item.id} record={item} lang={lang} onOpen={() => setSelected(item)} />
                    ))}
                  </div>
                  <Pager meta={mediaPageMeta} page={currentPage} setPage={setCurrentPage} t={t} />
                </>
              )}
            </>
          )}
        </div>
      </section>

      {selected && <ArchiveDetailsDialog record={selected} lang={lang} t={t} pageKey="media" onClose={() => setSelected(null)} />}
      {lightboxPhoto && <PhotoLightbox photo={lightboxPhoto} lang={lang} onClose={() => setLightboxPhoto(null)} />}
    </div>
  );
}

function QuotesPage({ page, lang, t }) {
  const [theme, setTheme] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const taxonomyQuery = useCachedQuery('taxonomy', (signal) => getTaxonomy({ signal }), { emptyData: null });
  const taxonomy = taxonomyQuery.data;
  const quoteFilters = theme ? { theme } : {};
  const state = useCachedQuery(
    pageCacheKey('quotes', { page: currentPage, limit: 24, filters: quoteFilters }),
    (signal) => getPageContent('quotes', { page: currentPage, limit: 24, filters: quoteFilters, signal }),
    { emptyData: [], attempt },
  );

  const groups = taxonomy?.quoteGroups || [];

  return (
    <>
      <PageHero
        page={page}
        lang={lang}
        count={state.meta?.total}
        subtitle={lang === 'ar' ? 'نصوص مختارة وموثقة بالمصدر والكتاب وسنة الإصدار والتحليل الفكري، مع إمكانية النسخ والمشاركة وتنزيل بطاقة اقتباس مصممة.' : 'Verified quotations linked to their source books, publication years, and scholarly commentary, with copy, share, and card download.'}
      />
      <div className="shell-inner page-content-band page-content-quotes">
        <div className="page-toolbar">
          <div className="chip-row">
            <button type="button" className={`chip${!theme ? ' active' : ''}`} onClick={() => { setTheme(''); setCurrentPage(1); }}>{t.all}</button>
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                className={`chip${theme === g ? ' active' : ''}`}
                onClick={() => { setTheme(g); setCurrentPage(1); }}
              >
                {g.replace(/^(?:الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة)\s*:\s*/, '')}
              </button>
            ))}
          </div>
          <label className="mobile-filter-select quotes-mobile-filter">
            <span>{lang === 'ar' ? 'تصفية حسب الموضوع' : 'Filter by topic'}</span>
            <select value={theme} onChange={(event) => { setTheme(event.target.value); setCurrentPage(1); }}>
              <option value="">{t.all}</option>
              {groups.map((group) => <option key={group} value={group}>{group.includes(':') ? group.slice(group.indexOf(':') + 1).trim() : group}</option>)}
            </select>
          </label>
        </div>

        <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
        {state.status === 'success' && state.data.length === 0 && <EmptyState t={t} />}
        {state.status === 'success' && state.data.length > 0 && (
          <>
            <div className="record-grid cols-2">
              {state.data.map((q) => (
                <QuoteCard key={q.id} record={q} lang={lang} t={t} />
              ))}
            </div>
            <Pager meta={state.meta} page={currentPage} setPage={setCurrentPage} t={t} />
          </>
        )}
      </div>
    </>
  );
}

/* ============================================================================
   Reform Project Listing Page (/positions) — NO numbering, links directly to /positions/:id
   ============================================================================ */

function PositionsPage({ page, lang, t }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || '';
  const [currentPage, setCurrentPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const taxonomyQuery = useCachedQuery('taxonomy', (signal) => getTaxonomy({ signal }), { emptyData: null });
  const taxonomy = taxonomyQuery.data;
  const posFilters = activeCategory ? { category: activeCategory } : {};
  const state = useCachedQuery(
    pageCacheKey('positions', { page: currentPage, limit: 24, filters: posFilters }),
    (signal) => getPageContent('positions', { page: currentPage, limit: 24, filters: posFilters, signal }),
    { emptyData: [], attempt },
  );

  const categories = taxonomy?.categories || [];
  const selectCategory = (group) => {
    setCurrentPage(1);
    if (group) setSearchParams({ category: group });
    else setSearchParams({});
  };

  return (
    <>
      <PageHero
        page={page}
        lang={lang}
        centered
        showChrome={false}
        heroClassName="positions-project-hero"
        subtitle={lang === 'ar' ? '\u0627\u0644\u0645\u062d\u0627\u0648\u0631 \u0627\u0644\u0645\u0631\u0643\u0632\u064a\u0629 \u0644\u0645\u0634\u0631\u0648\u0639 \u0631\u0627\u0634\u062f \u0627\u0644\u063a\u0646\u0648\u0634\u064a \u0627\u0644\u0641\u0643\u0631\u064a\u060c \u0645\u0646 \u0627\u0644\u062a\u062c\u062f\u064a\u062f \u0648\u0627\u0644\u062d\u0631\u064a\u0629 \u0625\u0644\u0649 \u0627\u0644\u062f\u0648\u0644\u0629 \u0648\u0627\u0644\u0645\u062c\u062a\u0645\u0639\u060c \u0645\u0639 \u0627\u0644\u0645\u0635\u0627\u062f\u0631 \u0648\u0627\u0644\u0643\u062a\u0627\u0628\u0627\u062a \u0627\u0644\u0645\u0631\u062a\u0628\u0637\u0629 \u0628\u0643\u0644 \u0645\u062d\u0648\u0631.' : "Core themes of Rached Ghannouchi's intellectual project, from renewal and freedom to the state and society, linked to their sources and writings."}
        heroExtra={(
          <div className="positions-axis-pills" role="group" aria-label={lang === 'ar' ? '\u0645\u062d\u0627\u0648\u0631 \u0627\u0644\u0645\u0634\u0631\u0648\u0639' : 'Project themes'}>
            <button type="button" className={`positions-axis-pill${activeCategory ? '' : ' active'}`} onClick={() => selectCategory('')}>
              <span>{lang === 'ar' ? '\u0627\u0644\u0643\u0644' : 'All'}</span><span className="positions-axis-count">{state.meta?.total ?? ''}</span>
            </button>
            {categories.map((group, index) => {
              const label = typeof group === 'string' ? group : (typeof group.name === 'string' ? group.name : group.name?.[lang] || group.group || group.label || group.title || '');
              const value = typeof group === 'string' ? group : (group.group || group.slug || label);
              if (!label) return null;
              return (
                <button key={group.id || value || index} type="button" className={`positions-axis-pill${activeCategory === value ? ' active' : ''}`} onClick={() => selectCategory(value)}>
                  <span>{label}</span>{group.count > 0 && <span className="positions-axis-count">{group.count}</span>}
                </button>
              );
            })}
            <label className="mobile-filter-select positions-mobile-filter">
              <span>{lang === 'ar' ? 'تصفية المحاور' : 'Filter themes'}</span>
              <select value={activeCategory} onChange={(event) => selectCategory(event.target.value)}>
                <option value="">{lang === 'ar' ? 'كل المحاور' : 'All themes'}</option>
                {categories.map((group, index) => {
                  const label = typeof group === 'string' ? group : (typeof group.name === 'string' ? group.name : group.name?.[lang] || group.group || group.label || group.title || '');
                  const value = typeof group === 'string' ? group : (group.group || group.slug || label);
                  return label ? <option key={group.id || value || index} value={value}>{label}</option> : null;
                })}
              </select>
            </label>
          </div>
        )}
      />
      <section id="positions-articles" className="positions-content-band">
        <div className="shell-inner page-content-positions">
        <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
        {state.status === 'success' && state.data.length === 0 && <EmptyState t={t} />}
        {state.status === 'success' && state.data.length > 0 && (
          <>
            <div className="record-grid">
              {state.data.map((topic) => (
                <RecordCard key={topic.id} record={topic} lang={lang} t={t} pageKey="positions" />
              ))}
            </div>
            <Pager meta={state.meta} page={currentPage} setPage={setCurrentPage} t={t} />
          </>
        )}
        </div>
      </section>
    </>
  );
}

/* ============================================================================
   Dedicated Reform Project Full Article Page (/positions/:id)
   ============================================================================ */

function BookDetailPage({ lang, t }) {
  const { id } = useParams();
  const [attempt, setAttempt] = useState(0);
  const state = useCachedQuery(`book:${id}`, (signal) => getBookById(id, { signal }), { emptyData: null, attempt });
  const isAr = lang === 'ar';

  const item = state.data?.item;
  const prev = state.data?.prev;
  const next = state.data?.next;
  const relatedTopics = state.data?.relatedTopics || [];
  const booksPage = pages.find((p) => p.key === 'books');
  const view = item ? adaptArchiveRecord(item, lang, 'books') : null;
  const isAbout = view?.kind === 'bookAbout';
  const coverUrl = view ? resolveAssetUrl(view.image) : '';
  const authorName = isAbout ? (item?.author || '—') : (isAr ? 'راشد الغنوشي' : 'Rached Ghannouchi');

  return (
    <div className={`detail-page${isAr ? ' is-rtl' : ''}`}>
      {/* 1. Monograph Header & 4-Cell Metadata Strip (Midnight) */}
      <header className="detail-hero">
        <div className="shell-inner detail-hero-inner">
          <div className="detail-topbar">
            <nav className="detail-breadcrumb" aria-label={isAr ? 'مسار التصفح' : 'Breadcrumb'}>
              <Link to="/">{pages[0][lang]}</Link>
              <span aria-hidden="true">/</span>
              <Link to={isAbout ? '/books?tab=about' : '/books'}>{booksPage[lang]}</Link>
              {view && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="is-current">{view.title}</span>
                </>
              )}
            </nav>
            <Link className="detail-back-pill" to={isAbout ? '/books?tab=about' : '/books'}>
              <MsIcon name={isAr ? 'arrow_forward' : 'arrow_back'} />
              <span>{t.backToBooks}</span>
            </Link>
          </div>

          {view && (
            <>
              <div className="detail-title-group">
                <span className="detail-gold-badge">
                  {view.groupLabel || view.typeLabel}
                </span>
                <h1>{view.title}</h1>
                {view.originalTitle && <div className="detail-orig-title">{view.originalTitle}</div>}
              </div>

              <div className="detail-meta-grid">
                <div className="detail-meta-card">
                  <span>{isAr ? 'المؤلف' : 'Author'}</span>
                  <strong>{authorName}</strong>
                </div>
                {view.year && (
                  <div className="detail-meta-card">
                    <span>{isAr ? 'سنة النشر' : 'Year'}</span>
                    <strong className="is-nums">{view.year}</strong>
                  </div>
                )}
                {view.pageCount && (
                  <div className="detail-meta-card">
                    <span>{isAr ? 'عدد الصفحات' : 'Pages'}</span>
                    <strong className="is-nums">{view.pageCount}</strong>
                  </div>
                )}
                {view.publisher && (
                  <div className="detail-meta-card">
                    <span>{isAr ? 'الناشر / المصدر' : 'Publisher'}</span>
                    <strong>{view.publisher}</strong>
                  </div>
                )}
                {item?.language && !view.publisher && (
                  <div className="detail-meta-card">
                    <span>{isAr ? 'اللغة' : 'Language'}</span>
                    <strong>{item.language}</strong>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {/* 2. Curved Light Surface: Summary + Cited Topics + Sidebar Cover */}
      <section className="detail-surface">
        <div className="shell-inner">
          {state.status !== 'success' && (
            <div style={{ paddingBlock: '32px' }}>
              <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
            </div>
          )}

          {state.status === 'success' && view && (
            <div className={`detail-book-grid${isAbout ? ' is-single' : ''}`}>
              <div className="detail-book-main">
                {isAbout && (item.googleBooksUrl || item.scholarUrl) && (
                  <div className="detail-study-actions">
                    {item.googleBooksUrl && (
                      <a className="lib-btn-primary" href={item.googleBooksUrl} target="_blank" rel="noreferrer noopener">
                        <MsIcon name="search" />
                        <span>{isAr ? 'البحث عن الكتاب (Google Books)' : 'Search on Google Books'}</span>
                      </a>
                    )}
                    {item.scholarUrl && (
                      <a className="lib-btn-secondary" href={item.scholarUrl} target="_blank" rel="noreferrer noopener">
                        <MsIcon name="school" />
                        <span>{isAr ? 'البحث الأكاديمي (Google Scholar)' : 'Search on Google Scholar'}</span>
                      </a>
                    )}
                  </div>
                )}

                {(item.overview || item.summary || view.body) && (
                  <article className="detail-summary-card">
                    <h2>
                      <MsIcon name="description" />
                      <span>{isAr ? 'نبذة عن الكتاب' : 'About this Book'}</span>
                    </h2>
                    <p>{item.overview || item.summary || view.body}</p>
                  </article>
                )}

                {relatedTopics.length > 0 && (
                  <div className="detail-topics-block">
                    <div className="detail-section-head">
                      <span>{isAr ? 'الربط المعرفي بالمشروع الفكري' : 'Intellectual Project Cross-Reference'}</span>
                      <h2>{t.citedInTopics}</h2>
                    </div>

                    <div className="detail-topics-grid">
                      {relatedTopics.map((topic, idx) => (
                        <Link
                          key={topic.id}
                          className="detail-topic-card"
                          to={`/positions/${encodeURIComponent(topic.id)}`}
                        >
                          <div className="detail-topic-card-top">
                            <span className="detail-topic-kicker">
                              {String(idx + 1).padStart(2, '0')} • {topic.group}
                            </span>
                            <h3>{topic.title}</h3>
                          </div>
                          <span className="detail-topic-link">
                            <span>{t.readArticle}</span>
                            <MsIcon name={isAr ? 'arrow_back' : 'arrow_forward'} />
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {(prev || next) && (
                  <div className="detail-nav-pair">
                    {prev ? (
                      <Link className="detail-nav-card" to={`/books/${encodeURIComponent(prev.id)}`}>
                        <small><MsIcon name={isAr ? 'arrow_forward' : 'arrow_back'} /><span>{t.prevBook}</span></small>
                        <strong>{prev.title}</strong>
                      </Link>
                    ) : <div />}
                    {next && (
                      <Link className="detail-nav-card" to={`/books/${encodeURIComponent(next.id)}`}>
                        <small><span>{t.nextBook}</span><MsIcon name={isAr ? 'arrow_back' : 'arrow_forward'} /></small>
                        <strong>{next.title}</strong>
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {!isAbout && (
                <aside className="detail-book-sidebar">
                  <div className={`detail-sidebar-cover${coverUrl ? ' has-img' : ''}`}>
                    {coverUrl ? (
                      <img src={coverUrl} alt={view.imageAlt || view.title} />
                    ) : (
                      <div className="detail-sidebar-cover-fallback">
                        <span className="is-top">{[view.year, isAr ? 'الطبعة الأولى' : 'First Edition'].filter(Boolean).join(' • ')}</span>
                        <div className="is-mid">
                          <strong>{view.title}</strong>
                          <small>{view.groupLabel || (isAr ? 'دراسة تأصيلية مقارنة' : 'Analytical Study')}</small>
                        </div>
                        <span className="is-author">{isAr ? 'راشد الغنوشي' : 'Rached Ghannouchi'}</span>
                      </div>
                    )}
                  </div>

                  {view.sourceUrl && (
                    <a
                      className="detail-download-btn"
                      href={view.sourceUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <MsIcon name="download" />
                      <span>{t.downloadBook}</span>
                    </a>
                  )}

                  <span className="detail-sidebar-caption">
                    {[isAr ? 'نسخة رقمية مفهرسة' : 'Indexed digital copy', view.pageCount, view.publisher].filter(Boolean).join(' • ')}
                  </span>
                </aside>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function PositionArticlePage({ lang, t }) {
  const { id } = useParams();
  const [attempt, setAttempt] = useState(0);
  const state = useCachedQuery(`position:${id}`, (signal) => getPositionById(id, { signal }), { emptyData: null, attempt });

  const item = state.data?.item;
  const prev = state.data?.prev;
  const next = state.data?.next;
  const related = state.data?.related || [];
  const positionsPage = pages.find((p) => p.key === 'positions');

  const sections = useMemo(() => {
    if (!item) return [];
    const defs = [
      { id: 'definition', icon: 'menu_book', title: lang === 'ar' ? 'التعريف بالموضوع' : 'Definition', content: item.definition, type: 'lead' },
      { id: 'position', icon: 'record_voice_over', title: lang === 'ar' ? 'موقف راشد الغنوشي' : 'Rached Ghannouchi’s Position', content: item.ghannouchiPosition || item.position, type: 'text' },
      { id: 'sharia', icon: 'gavel', title: lang === 'ar' ? 'التأصيل الشرعي' : 'Sharia Grounding', content: item.sharia_grounding, type: 'text' },
      { id: 'books', icon: 'auto_stories', title: lang === 'ar' ? 'كتبه ومؤلفاته حول الموضوع' : 'Related Books & Works', items: item.relatedBookLinks || [], fallbackItems: item.relatedBooks || [], type: 'linkedBooks' },
      { id: 'articles', icon: 'article', title: lang === 'ar' ? 'مقالاته وكتاباته' : 'Articles & Writings', explicitLinks: item.explicitArticleLinks || [], dbLinks: item.relatedArticles || [], fallbackItems: item.articlesAndWritings || [], type: 'linkedArticles' },
      { id: 'lectures', icon: 'play_circle', title: lang === 'ar' ? 'محاضراته وحواراته' : 'Lectures & Interviews', explicitLinks: item.explicitLectureLinks || [], dbLinks: item.relatedVideos || [], fallbackItems: item.lecturesAndInterviews || [], type: 'linkedVideos' },
      { id: 'testimonials', icon: 'groups', title: lang === 'ar' ? 'ماذا قال الآخرون عنه في هذا الموضوع؟' : 'What Others Said on This Topic', content: item.testimonialsOnTopic, type: 'text' },
      { id: 'debates', icon: 'forum', title: lang === 'ar' ? 'النقاش والنقد' : 'Debate & Critique', content: item.debatesAndCritiques || item.refutations, type: 'text' },
      { id: 'history', icon: 'history_edu', title: lang === 'ar' ? 'موقفه في الممارسة والتاريخ' : 'Historical Application', content: item.historicalApplication || item.historical_context, type: 'text' },
      { id: 'consensus', icon: 'handshake', title: lang === 'ar' ? 'السياق الوطني والتوافق' : 'National Context & Consensus', content: item.consensus_national_aspect, type: 'text' },
      { id: 'quotes', icon: 'format_quote', title: lang === 'ar' ? 'أبرز الاقتباسات' : 'Key Quotations', items: item.keyQuotes, type: 'quotes' },
      { id: 'evolution', icon: 'timeline', title: lang === 'ar' ? 'الخلاصة والتطور' : 'Summary & Evolution', content: item.evolutionSummary || item.summary, type: 'text' },
      { id: 'legacy', icon: 'workspace_premium', title: lang === 'ar' ? 'الأثر والإرث' : 'Impact & Legacy', content: item.impact_and_legacy, type: 'text' },
    ];
    return defs.filter((s) => {
      if (s.type === 'linkedBooks') return (s.items?.length || 0) > 0 || (s.fallbackItems?.length || 0) > 0;
      if (s.type === 'linkedArticles' || s.type === 'linkedVideos') return (s.explicitLinks?.length || 0) > 0 || (s.dbLinks?.length || 0) > 0 || (s.fallbackItems?.length || 0) > 0;
      if (s.type === 'list' || s.type === 'quotes') return Array.isArray(s.items) && s.items.length > 0;
      return Boolean(s.content && String(s.content).trim());
    });
  }, [item, lang]);

  return (
    <>
      <section className="page-hero obsidian-grid-bg editorial-detail-hero">
        <div className="shell-inner">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">{pages[0][lang]}</Link>
            <span aria-hidden="true">/</span>
            <Link to="/positions">{positionsPage[lang]}</Link>
            {item && (
              <>
                <span aria-hidden="true">/</span>
                <span>{item.displayTitle || item.title}</span>
              </>
            )}
          </nav>

          {item && (
            <>
              <div className="eyebrow-pill">
                <MsIcon name="account_tree" />
                <span>{item.cleanGroup || item.group || positionsPage[lang]}</span>
              </div>
              <h1>{item.displayTitle || item.title}</h1>
            </>
          )}
          <div style={{ marginTop: '14px' }}>
            <Link className="inline-gold-link" to={item?.group ? `/positions?category=${encodeURIComponent(item.group)}` : '/positions'}>
              <MsIcon name={lang === 'ar' ? 'arrow_forward' : 'arrow_back'} />
              <span>{t.backToReform}</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="shell-inner">
        {state.status !== 'success' && (
          <div style={{ paddingBlock: '48px' }}>
            <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
          </div>
        )}

        {state.status === 'success' && item && (
          <div className="article-layout">
            <aside className="article-toc" aria-label={t.tocTitle}>
              <h2 className="article-toc-title">{t.tocTitle}</h2>
              <nav>
                {sections.map((section) => (
                  <a key={section.id} href={`#section-${section.id}`}>{section.title}</a>
                ))}
              </nav>
            </aside>

            <article className="article-body">
              {sections.map((section) => {
                if (section.type === 'lead') {
                  return (
                    <section key={section.id} id={`section-${section.id}`} className="article-lead-card">
                      <h2><MsIcon name={section.icon} /><span>{section.title}</span></h2>
                      <p>{section.content}</p>
                    </section>
                  );
                }
                if (section.type === 'linkedBooks') {
                  const entries = section.items?.length
                    ? section.items
                    : section.fallbackItems.map((label) => ({ label, matched: false, href: null }));
                  return (
                    <section key={section.id} id={`section-${section.id}`} className="article-section-card">
                      <h2><MsIcon name={section.icon} /><span>{section.title}</span></h2>
                      <ul className="article-list-linked">
                        {entries.map((entry, idx) => (
                          <li key={idx} className="linked-resource-row">
                            <div className="linked-resource-main">
                              {entry.coverImage ? (
                                <img className="linked-resource-thumb" src={resolveAssetUrl(entry.coverImage)} alt={entry.title || entry.label} loading="lazy" />
                              ) : (
                                <MsIcon name="menu_book" />
                              )}
                              <div className="linked-resource-text">
                                <strong>{entry.matched ? entry.title : entry.label}</strong>
                                {entry.matched && entry.year && <small className="mono">{entry.year}</small>}
                              </div>
                            </div>
                            {entry.href && (
                              <Link className="linked-resource-btn" to={entry.href}>
                                <MsIcon name="menu_book" />
                                <span>{t.openBook}</span>
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                }
                if (section.type === 'linkedArticles') {
                  const explicit = section.explicitLinks?.length
                    ? section.explicitLinks
                    : section.fallbackItems.map((label) => ({ label, matched: false, href: null }));
                  const dbArticles = section.dbLinks || [];
                  return (
                    <section key={section.id} id={`section-${section.id}`} className="article-section-card">
                      <h2><MsIcon name={section.icon} /><span>{section.title}</span></h2>
                      {explicit.length > 0 && (
                        <ul className="article-list-linked">
                          {explicit.map((entry, idx) => (
                            <li key={`ex-${idx}`} className="linked-resource-row">
                              <div className="linked-resource-main">
                                <MsIcon name="description" />
                                <div className="linked-resource-text">
                                  <strong>{entry.matched ? entry.title : entry.label}</strong>
                                  {entry.matched && (entry.sourceName || entry.date) && (
                                    <small>{[entry.sourceName, entry.date].filter(Boolean).join(' • ')}</small>
                                  )}
                                </div>
                              </div>
                              {entry.href && (
                                <Link className="linked-resource-btn" to={entry.href}>
                                  <MsIcon name="article" />
                                  <span>{t.openArticle}</span>
                                </Link>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      {dbArticles.length > 0 && (
                        <>
                          <h3 className="linked-sub-heading">
                            <MsIcon name="library_books" />
                            <span>{t.relatedBooksFromDb}</span>
                          </h3>
                          <ul className="article-list-linked">
                            {dbArticles.map((art) => (
                              <li key={art.id} className="linked-resource-row">
                                <div className="linked-resource-main">
                                  <MsIcon name="article" />
                                  <div className="linked-resource-text">
                                    <strong>{art.title}</strong>
                                    <small>{[art.sourceName, art.date ? formatArabicDate(art.date, lang) : ''].filter(Boolean).join(' • ')}</small>
                                  </div>
                                </div>
                                <Link className="linked-resource-btn" to={art.href}>
                                  <span>{t.openArticle}</span>
                                  <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </section>
                  );
                }
                if (section.type === 'linkedVideos') {
                  const explicit = section.explicitLinks?.length
                    ? section.explicitLinks
                    : section.fallbackItems.map((label) => ({ label, matched: false, href: null }));
                  const dbVideos = section.dbLinks || [];
                  return (
                    <section key={section.id} id={`section-${section.id}`} className="article-section-card">
                      <h2><MsIcon name={section.icon} /><span>{section.title}</span></h2>
                      {explicit.length > 0 && (
                        <ul className="article-list-linked">
                          {explicit.map((entry, idx) => (
                            <li key={`vl-${idx}`} className="linked-resource-row">
                              <div className="linked-resource-main">
                                <MsIcon name="mic" />
                                <div className="linked-resource-text">
                                  <strong>{entry.matched ? entry.title : entry.label}</strong>
                                </div>
                              </div>
                              {entry.href && (
                                <Link className="linked-resource-btn" to={entry.href}>
                                  <MsIcon name="play_circle" />
                                  <span>{t.openLecture}</span>
                                </Link>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      {dbVideos.length > 0 && (
                        <>
                          <h3 className="linked-sub-heading">
                            <MsIcon name="video_library" />
                            <span>{t.relatedVideosFromDb}</span>
                          </h3>
                          <ul className="article-list-linked">
                            {dbVideos.map((vid) => (
                              <li key={vid.id} className="linked-resource-row">
                                <div className="linked-resource-main">
                                  <MsIcon name="play_circle" />
                                  <div className="linked-resource-text">
                                    <strong>{vid.title}</strong>
                                    <small>{[vid.category, vid.date].filter(Boolean).join(' • ')}</small>
                                  </div>
                                </div>
                                <Link className="linked-resource-btn" to={vid.href}>
                                  <span>{t.openLecture}</span>
                                  <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </section>
                  );
                }
                if (section.type === 'quotes') {
                  return (
                    <section key={section.id} id={`section-${section.id}`} className="article-section-card">
                      <h2><MsIcon name={section.icon} /><span>{section.title}</span></h2>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {section.items.map((q, idx) => (
                          <blockquote key={idx} className="article-quote-item">{q}</blockquote>
                        ))}
                      </div>
                    </section>
                  );
                }
                return (
                  <section key={section.id} id={`section-${section.id}`} className="article-section-card">
                    <h2><MsIcon name={section.icon} /><span>{section.title}</span></h2>
                    <p>{section.content}</p>
                  </section>
                );
              })}

              {(prev || next) && (
                <div className="article-nav-pair">
                  {prev ? (
                    <Link className="article-nav-card" to={`/positions/${encodeURIComponent(prev.id)}`}>
                      <small><MsIcon name={lang === 'ar' ? 'arrow_forward' : 'arrow_back'} /><span>{t.prevTopic}</span></small>
                      <strong>{prev.title}</strong>
                    </Link>
                  ) : <div />}
                  {next && (
                    <Link className="article-nav-card" to={`/positions/${encodeURIComponent(next.id)}`}>
                      <small><span>{t.nextTopic}</span><MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} /></small>
                      <strong>{next.title}</strong>
                    </Link>
                  )}
                </div>
              )}
            </article>
          </div>
        )}
      </div>

      {state.status === 'success' && related.length > 0 && (
        <section className="article-related-section">
          <div className="shell-inner">
            <div className="section-header">
              <div className="section-header-title">
                <span className="section-kicker">{item?.cleanGroup || positionsPage[lang]}</span>
                <h2>{t.relatedTopicsTitle}</h2>
              </div>
            </div>
            <div className="record-grid">
              {related.map((other) => (
                <Link key={other.id} className="archive-card" to={`/positions/${encodeURIComponent(other.id)}`}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <span className="record-category">{other.group}</span>
                    <h3>{other.title}</h3>
                    {other.definition && <p className="archive-summary">{other.definition}</p>}
                  </div>
                  <div className="card-footer-actions">
                    <span className="inline-gold-link">
                      <span>{t.readArticle}</span>
                      <MsIcon name={lang === 'ar' ? 'arrow_back' : 'arrow_forward'} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

const TESTIMONIAL_CATEGORY_GROUPS = [
  { key: 'scholars', ar: 'علماء ومفكرون', en: 'Scholars & thinkers', names: [
    'محمد سليم العوا', 'طه جابر العلواني', 'علي محمد الصلابي', 'فيصل مولوي', 'علي محيي الدين القره داغي', 'محمد الحسن الددو', 'أحمد الريسوني', 'عبد المجيد النجار', 'يوسف القرضاوي', 'عبد الله جاب الله', 'عبد الكريم بكار', 'حسن الترابي', 'محمد عمارة', 'عبد الفتاح أبو غدة', 'مصطفى الزلمي', 'الطيب برغوث', 'عمار الطالبي', 'محمد الشريف القاهر', 'فتحي يكن', 'عصام العطار', 'أحمد العسال', 'توفيق الشاوي', 'فتحي عثمان', 'طارق رمضان', 'محمد غورماز', 'الهيئة العلمية لوقف خير الدين باشا التونسي',
  ] },
  { key: 'palestine', ar: 'قادة فلسطين', en: 'Palestinian leaders', names: [
    'منير شفيق', 'خالد مشعل', 'إسماعيل هنية', 'صلاح عبد المقصود',
  ] },
  { key: 'political', ar: 'فكر سياسي', en: 'Political thought', names: [
    'المنصف المرزوقي', 'محمد المختار الشنقيطي', 'عبد الإله بنكيران', 'سعد الدين العثماني', 'طارق الهاشمي', 'عبد الرزاق مقري', 'عزمي بشارة', 'رضوان السيد', 'رضوان المصمودي', 'عزام التميمي', 'محمد الهاشمي الحامدي', 'فهمي هويدي', 'طارق البشري', 'سيف الدين عبد الفتاح', 'بشير نافع', 'نوح فيلدمان', 'غراهام أوليفر فولر', 'داليا مجاهد', 'هبة رؤوف عزت', 'عبد الله النفيسي', 'أبو يعرب المرزوقي', 'علي فخرو', 'خير الدين حسيب', 'عبد الوهاب الأفندي', 'مهنا الحبيل', 'عبد المنعم أبو الفتوح', 'عصام العريان', 'عبد الحميد الإبراهيمي', 'مارتن إنديك', 'جيل كيبيل',
  ] },
  { key: 'tunisian', ar: 'شخصيات تونسية', en: 'Tunisian figures', names: [
    'رفيق عبد السلام', 'عبد الفتاح مورو', 'أحمد المستيري', 'أحمد نجيب الشابي', 'أحميدة النيفر', 'صلاح الدين الجورشي', 'عبد السلام المسدي', 'أحمد بن صالح',
  ] },
  { key: 'international', ar: 'قادة دوليون', en: 'International leaders', names: [
    'عبد الله غُل', 'رجب طيب أردوغان', 'مصطفى شنطوب', 'نعمان كورتولموش', 'أنور إبراهيم', 'أحمد داود أوغلو', 'إبراهيم كالين', 'مهاتير محمد',
  ] },
  { key: 'academics', ar: 'باحثون وأكاديميون', en: 'Researchers & academics', names: [
    'ياسين أقطاي', 'جون إسبوزيتو', 'فرانسوا بورغا', 'فهمي الجدعان',
  ] },
  { key: 'media_rights', ar: 'إعلام وحقوق', en: 'Media & human rights', names: [
    'وضاح خنفر', 'توكل كرمان', 'خديجة بن قنة', 'أحمد منصور', 'فيصل القاسم',
  ] },
];

function normalizeTestimonialPerson(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/^(?:(?:الدكتور|دكتور|الأستاذ|أستاذ|الشيخ|شيخ|الرئيس|الوزير|الإعلامي|المهندس)\s+)+/u, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLocaleLowerCase('ar');
}

function TestimonialsPage({ page, lang, t }) {
  const [filterText, setFilterText] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [attempt, setAttempt] = useState(0);
  const isAr = lang === 'ar';
  const state = useCachedQuery(
    pageCacheKey('testimonials', { page: 1, limit: 100 }),
    (signal) => getPageContent('testimonials', { page: 1, limit: 100, signal }),
    { emptyData: [], attempt },
  );

  const totalCount = state.meta?.total ?? state.data.length;

  const personCategory = useMemo(() => {
    const result = new Map();
    TESTIMONIAL_CATEGORY_GROUPS.forEach((group, groupIndex) => {
      group.names.forEach((name, memberIndex) => {
        result.set(normalizeTestimonialPerson(name), { key: group.key, groupIndex, memberIndex });
      });
    });
    const internationalIndex = TESTIMONIAL_CATEGORY_GROUPS.findIndex((group) => group.key === 'international');
    ['عبد الله غول', 'عبدالله غول', 'عبدالله غُل'].forEach((name) => {
      result.set(normalizeTestimonialPerson(name), { key: 'international', groupIndex: internationalIndex, memberIndex: 0 });
    });
    return result;
  }, []);

  const shown = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return state.data.map((item, sourceIndex) => {
      const person = normalizeTestimonialPerson(item.person_name || item.contributorName);
      return { item, sourceIndex, category: personCategory.get(person) };
    }).filter(({ item, category }) => {
      if (roleFilter !== 'all' && category?.key !== roleFilter) return false;
      if (!q) return true;
      const role = `${item.contributorTitle || item.role_title || ''}`.toLowerCase();
      return `${item.person_name || item.contributorName || ''} ${role} ${item.testimonial_quote || item.fullTestimonial || ''}`.toLowerCase().includes(q);
    }).sort((a, b) => {
      const aGroup = a.category?.groupIndex ?? TESTIMONIAL_CATEGORY_GROUPS.length;
      const bGroup = b.category?.groupIndex ?? TESTIMONIAL_CATEGORY_GROUPS.length;
      return aGroup - bGroup
        || (a.category?.memberIndex ?? a.sourceIndex) - (b.category?.memberIndex ?? b.sourceIndex)
        || a.sourceIndex - b.sourceIndex;
    }).map(({ item }) => item);
  }, [state.data, filterText, roleFilter, personCategory]);
  return (
    <div className={`testi-page${isAr ? ' is-rtl' : ''}`}>
      {/* 1. Midnight Hero with Monumental Title + Live Counter Card */}
      <header className="testi-hero" aria-labelledby="testimonials-page-title">
        <div className="shell-inner testi-hero-grid">
          <div className="testi-hero-copy">
            <span className="testi-hero-badge">
              <MsIcon name="format_quote" />
              <span>{isAr ? 'أرشيف الشهادات' : 'Testimonial Archive'}</span>
            </span>
            <h1 id="testimonials-page-title">
              {isAr ? 'قالوا ' : 'Voices '}
              <em>{isAr ? 'عنه' : 'about him'}</em>
            </h1>
            <p>
              {isAr
                ? 'شهادات ومواقف موثقة من مفكرين وأكاديميين وسياسيين حول راشد الغنوشي وفكره وتجربته.'
                : 'Documented words and perspectives from thinkers, academics, and public figures on Rached Ghannouchi, his thought, and his experience.'}
            </p>
          </div>

          <aside className="testi-counter-card" aria-label={isAr ? 'عدد الشهادات' : 'Testimony count'}>
            <strong>{totalCount}</strong>
            <span className="is-gold">{isAr ? 'شهادة موثقة' : 'Documented voices'}</span>
            <small>{isAr ? 'من الأرشيف الفكري والسياسي' : 'From the intellectual archive'}</small>
          </aside>
        </div>
      </header>

      {/* 2. Mist-Light Filter & Search Ribbon */}
      <section className="testi-filter-bar" aria-label={isAr ? 'أدوات تصفية الشهادات' : 'Testimonial filters'}>
        <div className="shell-inner testi-filter-inner">
          <div className="testi-filter-left">
            <span className="testi-count-label">
              {isAr ? `أصوات وشهادات • ${shown.length} شهادة` : `Voices & testimonies • ${shown.length}`}
            </span>
            <div className="testi-role-chips" role="group" aria-label={isAr ? 'تصنيف الشهادات' : 'Filter by category'}>
              <button
                type="button"
                className={`testi-chip${roleFilter === 'all' ? ' is-active' : ''}`}
                aria-pressed={roleFilter === 'all'}
                onClick={() => setRoleFilter('all')}
              >
                {isAr ? 'الكل' : 'All'}
              </button>
              {TESTIMONIAL_CATEGORY_GROUPS.map((group) => (
                <button
                  key={group.key}
                  type="button"
                  className={`testi-chip${roleFilter === group.key ? ' is-active' : ''}`}
                  aria-pressed={roleFilter === group.key}
                  onClick={() => setRoleFilter(group.key)}
                >
                  {isAr ? group.ar : group.en}
                </button>
              ))}
            </div>
          </div>
          <label className="mobile-filter-select testi-mobile-filter">
            <span>{isAr ? 'تصفية حسب الفئة' : 'Filter by category'}</span>
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="all">{isAr ? 'كل الفئات' : 'All categories'}</option>
              {TESTIMONIAL_CATEGORY_GROUPS.map((group) => <option key={group.key} value={group.key}>{isAr ? group.ar : group.en}</option>)}
            </select>
          </label>

          <div className="testi-search-pill">
            <MsIcon name="search" />
            <input
              type="search"
              value={filterText}
              placeholder={isAr ? 'تصفية الشهادات بالاسم أو الصفة أو النص...' : 'Filter by name, role, or quote...'}
              onChange={(e) => setFilterText(e.target.value)}
            />
            {filterText && (
              <button type="button" className="testi-clear-btn" onClick={() => setFilterText('')}>
                {t.clear}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. Curved Light Surface with 2-Column Editorial Cards */}
      <section className="testi-surface">
        <div className="shell-inner">
          <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
          {state.status === 'success' && shown.length === 0 && <EmptyState t={t} />}
          {state.status === 'success' && shown.length > 0 && (
            <div className="testi-grid" aria-label={isAr ? 'الشهادات' : 'Testimonials'}>
              {shown.map((item, index) => (
                <TestimonialCard key={item.id} record={item} index={index + 1} lang={lang} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function AchievementsPage({ page, lang, t }) {
  const [category, setCategory] = useState('');
  const [attempt, setAttempt] = useState(0);
  const state = useCachedQuery(
    pageCacheKey('achievements', { page: 1, limit: 100 }),
    (signal) => getPageContent('achievements', { page: 1, limit: 100, signal }),
    { emptyData: [], attempt },
  );

  const categories = useMemo(
    () => [...new Set(state.data.map((a) => a.category).filter(Boolean))],
    [state.data],
  );
  const shown = category ? state.data.filter((a) => a.category === category) : state.data;

  return (
    <>
      <section className="achievements-masthead" aria-labelledby="achievements-page-title">
        <div className="shell-inner achievements-masthead-inner">
          <div className="achievements-masthead-copy">
            <div className="achievements-masthead-kicker"><MsIcon name="workspace_premium" /><span>{lang === 'ar' ? '\u0633\u062c\u0644 \u0627\u0644\u0645\u062d\u0637\u0627\u062a \u0627\u0644\u0645\u0648\u062b\u0642\u0629' : 'Documented achievements'}</span></div>
            <h1 id="achievements-page-title">{lang === 'ar' ? '\u0627\u0644\u0625\u0646\u062c\u0627\u0632\u0627\u062a \u0648\u0627\u0644\u0645\u0648\u0627\u0642\u0641' : 'Achievements & positions'}</h1>
            <p>{lang === 'ar' ? '\u0623\u062b\u0631 \u0645\u0648\u062b\u0642 \u0644\u0645\u062d\u0637\u0627\u062a \u0641\u0643\u0631\u064a\u0629 \u0648\u0633\u064a\u0627\u0633\u064a\u0629 \u0648\u0648\u0637\u0646\u064a\u0629 \u0634\u0643\u0644\u062a \u0645\u0633\u064a\u0631\u0629 \u0631\u0627\u0634\u062f \u0627\u0644\u063a\u0646\u0648\u0634\u064a.' : "A documented record of the intellectual, political, and national milestones that shaped Rached Ghannouchi's journey."}</p>
          </div>
          <div className="achievements-masthead-count" aria-label={lang === 'ar' ? '\u0639\u062f\u062f \u0627\u0644\u0625\u0646\u062c\u0627\u0632\u0627\u062a' : 'Achievement count'}>
            <span className="achievements-masthead-count-label">{lang === 'ar' ? '\u0645\u062d\u0637\u0629 \u0645\u0648\u062b\u0642\u0629' : 'DOCUMENTED MILESTONE'}</span>
            <strong>{String(state.meta?.total ?? state.data.length).padStart(2, '0')}</strong>
            <span className="achievements-masthead-count-foot">{lang === 'ar' ? '\u0641\u0643\u0631 \u0648\u062a\u062c\u0631\u0628\u0629 \u0648\u0645\u0648\u0627\u0642\u0641' : 'THOUGHT, EXPERIENCE & ACTION'}</span>
          </div>
          <div className="achievements-masthead-rule" aria-hidden="true"><span /><span /><span /><span /><span /></div>
        </div>
      </section>
      <section className="achievements-filter-band">
        <div className="shell-inner achievements-filter-inner">
          <div className="achievements-filter-head">
            <div>
              <span className="section-kicker">{lang === 'ar' ? '\u0645\u062d\u0637\u0627\u062a \u0645\u0648\u062b\u0642\u0629' : 'Documented milestones'}</span>
              <h2>{category || (lang === 'ar' ? '\u0645\u0646 \u0645\u0633\u064a\u0631\u0629 \u0627\u0644\u0634\u064a\u062e' : 'Across the Sheikh’s career')}</h2>
            </div>
            <span className="achievements-results-count">{shown.length} {lang === 'ar' ? '\u0625\u0646\u062c\u0627\u0632 \u0645\u0648\u062b\u0642' : 'documented achievements'}</span>
          </div>
          <div className="achievements-filters" role="group" aria-label={lang === 'ar' ? '\u062a\u0635\u0646\u064a\u0641 \u0627\u0644\u0625\u0646\u062c\u0627\u0632\u0627\u062a' : 'Filter achievements by category'}>
            <button type="button" className={`achievements-filter${!category ? ' active' : ''}`} aria-pressed={!category} onClick={() => setCategory('')}>{t.all}</button>
            {categories.map((cat) => (
              <button key={cat} type="button" className={`achievements-filter${category === cat ? ' active' : ''}`} aria-pressed={category === cat} onClick={() => setCategory(cat)}>{cat}</button>
            ))}
          </div>
          <label className="mobile-filter-select achievements-mobile-filter">
            <span>{lang === 'ar' ? 'تصفية حسب التصنيف' : 'Filter by category'}</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">{t.all}</option>
              {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </label>
        </div>
      </section>

      <main className="achievements-surface page-content-achievements">
        <div className="shell-inner">
        <RemoteState status={state.status} error={state.error} retry={() => setAttempt((c) => c + 1)} t={t} />
        {state.status === 'success' && shown.length === 0 && <EmptyState t={t} />}
        {state.status === 'success' && shown.length > 0 && (
          <div className="achievements-ledger" aria-label={lang === 'ar' ? '\u0633\u062c\u0644 \u0627\u0644\u0625\u0646\u062c\u0627\u0632\u0627\u062a' : 'Achievement record'}>
            {shown.map((item) => <AchievementCard key={item.id} record={item} lang={lang} />)}
          </div>
        )}
      </div>
      </main>
    </>
  );
}

function SearchPage({ page, lang, t }) {
  const [searchParams] = useSearchParams();
  const routeQuery = searchParams.get('q') || '';
  const focusId = searchParams.get('focus') || '';
  const [draft, setDraft] = useState(routeQuery);
  const [query, setQuery] = useState(routeQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ status: 'idle', data: [], meta: null, error: null });
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (routeQuery && routeQuery !== query) {
      setDraft(routeQuery);
      setQuery(routeQuery);
      setCurrentPage(1);
    }
  }, [routeQuery, query]);

  useEffect(() => {
    if (!query) {
      setResult({ status: 'idle', data: [], meta: null, error: null });
      return undefined;
    }
    const controller = new AbortController();
    setResult({ status: 'loading', data: [], meta: null, error: null });
    searchArchive({ q: query, lang, page: currentPage, limit: 24, signal: controller.signal })
      .then((res) => setResult({ status: 'success', data: res.data || [], meta: res.meta, error: null }))
      .catch((error) => { if (error.name !== 'AbortError') setResult({ status: 'error', data: [], meta: null, error }); });
    return () => controller.abort();
  }, [query, lang, currentPage, attempt]);

  useEffect(() => {
    if (result.status !== 'success' || !focusId || selected) return;
    const focusedRecord = result.data.find((record) => String(record.id) === String(focusId));
    if (focusedRecord) setSelected(focusedRecord);
  }, [result.status, result.data, focusId, selected]);

  const submit = (event) => {
    event.preventDefault();
    const value = draft.trim();
    setCurrentPage(1);
    setQuery(value);
    if (value === query) setAttempt((c) => c + 1);
  };

  return (
    <>
      <PageHero
        page={page}
        lang={lang}
        subtitle={lang === 'ar' ? 'ابحث في لحظة واحدة عبر الكتب والمؤلفات، الدراسات، الخط الزمني، المشروع الفكري، الاقتباسات، الشهادات، والمرئيات.' : 'Search instantly across books, studies, timeline, the intellectual project, quotes, testimonials, and media.'}
      />
      <div className="shell-inner page-content-band page-content-search">
        <form className="search-command" onSubmit={submit}>
          <label htmlFor="archive-search" className="section-kicker">{t.searchLabel}</label>
          <div className="search-controls">
            <input
              id="archive-search"
              className="field-input"
              type="search"
              value={draft}
              maxLength={200}
              required
              placeholder={t.searchPlaceholder}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button className="btn btn-gold" type="submit">
              <MsIcon name="search" /><span>{t.submit}</span>
            </button>
          </div>
          <div className="chip-row">
            {['الديمقراطية', 'الحريات العامة', 'التوافق', 'تشاتام هاوس', 'المرأة', 'دستور 2014'].map((term) => (
              <button
                key={term}
                type="button"
                className="chip"
                onClick={() => { setDraft(term); setQuery(term); setCurrentPage(1); }}
              >
                {term}
              </button>
            ))}
          </div>
        </form>

        {result.status === 'idle' && <p className="request-state">{t.noSearch}</p>}
        <RemoteState status={result.status} error={result.error} retry={() => setAttempt((c) => c + 1)} t={t} />
        {result.status === 'success' && (
          <>
            <p className="result-count">{t.resultCount}: {result.meta?.total ?? result.data.length}</p>
            {result.data.length === 0 ? (
              <EmptyState t={t} />
            ) : (
              <div className="record-grid">
                {result.data.map((record) => (
                  <RecordCard key={record.id} record={record} lang={lang} t={t} pageKey="search" onOpen={() => setSelected(record)} />
                ))}
              </div>
            )}
            <Pager meta={result.meta} page={currentPage} setPage={setCurrentPage} t={t} />
          </>
        )}
      </div>
      {selected && <ArchiveDetailsDialog record={selected} lang={lang} t={t} pageKey="search" onClose={() => setSelected(null)} />}
    </>
  );
}

function NotFound({ t }) {
  return (
    <div className="shell-inner page-content-band">
      <div className="empty-state">
        <span className="mono" style={{ color: 'var(--text-accent)' }}>404</span>
        <h2>{t.notFound}</h2>
        <Link className="btn btn-gold" to="/">{t.backHome}</Link>
      </div>
    </div>
  );
}

function PwaInstallButton({ lang }) {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const checkInstalled = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    setInstalled(checkInstalled());
    const captureInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setShowInstructions(false);
    };
    window.addEventListener('beforeinstallprompt', captureInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) {
      setShowInstructions((shown) => !shown);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === 'accepted') setInstalled(true);
    setInstallPrompt(null);
  };

  const isAppleMobile = typeof navigator !== 'undefined'
    && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const instructions = lang === 'ar'
    ? isAppleMobile
      ? 'في Safari، اضغط زر المشاركة ثم اختر «إضافة إلى الشاشة الرئيسية».'
      : 'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». '
    : isAppleMobile
      ? 'In Safari, tap Share, then choose “Add to Home Screen”.'
      : 'Choose “Install app” or “Add to Home Screen” from your browser menu.';

  return (
    <div className="pwa-install-wrap">
      <button className="pwa-install-btn" type="button" onClick={installApp} disabled={installed} aria-expanded={showInstructions}>
        <MsIcon name={installed ? 'check_circle' : 'install_mobile'} />
        <span>{installed ? (lang === 'ar' ? 'التطبيق مثبت' : 'App installed') : (lang === 'ar' ? 'تنزيل التطبيق' : 'Install app')}</span>
      </button>
      {showInstructions && !installed && <p className="pwa-install-instructions" role="status">{instructions}</p>}
    </div>
  );
}

function Shell() {
  const [lang, setLang] = useState('ar');
  const [theme, setTheme] = useState(() => {
    try { return window.localStorage.getItem('rg_theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  const location = useLocation();
  const t = copy[lang];
  const currentPage = useMemo(() => pages.find((page) => page.path === location.pathname), [location.pathname]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#06131A' : '#091B24');
    try { window.localStorage.setItem('rg_theme', theme); } catch { /* Storage can be disabled by the browser. */ }
    document.title = `${t.title} · ${currentPage?.[lang] || t.title}`;
  }, [lang, currentPage, t, theme]);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const skipPageKeys = currentPage?.key === 'media'
      ? ['media', 'gallery']
      : [currentPage?.key].filter(Boolean);
    prefetchAllArchiveData({ skipPageKeys });
  }, [currentPage]);

  const byKey = (key) => pages.find((p) => p.key === key);

  return (
    <div className={`app app-${lang}`} data-theme={theme}>
      <a className="skip-link" href="#main-content">{t.skipToContent}</a>
      <Header lang={lang} setLang={setLang} t={t} />
      <main className="app-main" id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home lang={lang} t={t} />} />
          <Route path="/about" element={<AboutSitePage page={byKey('about')} lang={lang} />} />
          <Route path="/biography" element={<BiographyPage page={byKey('biography')} lang={lang} t={t} />} />
          <Route path="/books" element={<BooksPage page={byKey('books')} lang={lang} t={t} />} />
          <Route path="/books/:id" element={<BookDetailPage lang={lang} t={t} />} />
          <Route path="/articles/:id" element={<ArticleReaderPage lang={lang} t={t} />} />
          <Route path="/media" element={<MediaPage page={byKey('media')} lang={lang} t={t} />} />
          <Route path="/quotes" element={<QuotesPage page={byKey('quotes')} lang={lang} t={t} />} />
          <Route path="/testimonials" element={<TestimonialsPage page={byKey('testimonials')} lang={lang} t={t} />} />
          <Route path="/positions" element={<PositionsPage page={byKey('positions')} lang={lang} t={t} />} />
          <Route path="/positions/:id" element={<PositionArticlePage lang={lang} t={t} />} />
          <Route path="/achievements" element={<AchievementsPage page={byKey('achievements')} lang={lang} t={t} />} />
          <Route path="/search" element={<SearchPage page={byKey('search')} lang={lang} t={t} />} />
          <Route path="*" element={<NotFound t={t} />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="shell-inner footer-shell">
          <div className="footer-grid">
            <div className="footer-brand">
              <strong>{t.brandName}</strong>
              <p>{lang === 'ar' ? 'أرشيف فكري مستقل يوثّق مؤلفات الشيخ راشد الغنوشي ومحاضراته ومشروعه الإصلاحي. هذا الموقع غير رسمي ولا يمثّل الشيخ أو أي جهة رسمية.' : 'An independent intellectual archive documenting Sheikh Rached Ghannouchi’s writings, lectures, and reform project. This website is unofficial and does not represent the Sheikh or any official organization.'}</p>
            </div>

            <nav className="footer-columns" aria-label={lang === 'ar' ? 'روابط التذييل' : 'Footer links'}>
              <div className="footer-col">
                <h3>{lang === 'ar' ? 'المحتوى' : 'Content'}</h3>
                <Link to="/books">{lang === 'ar' ? 'المؤلفات والكتب' : 'Written Works'}</Link>
                <Link to="/media">{lang === 'ar' ? 'سيرته بلسانه' : 'Media & Talks'}</Link>
                <Link to="/media?tab=gallery">{lang === 'ar' ? 'صور من المسيرة' : 'Photo Gallery'}</Link>
              </div>
              <div className="footer-col">
                <h3>{lang === 'ar' ? 'المشروع' : 'Project'}</h3>
                <Link to="/positions">{lang === 'ar' ? 'المشروع الفكري' : 'Intellectual Project'}</Link>
                <Link to="/biography">{lang === 'ar' ? 'الخط الزمني' : 'Biography'}</Link>
                <Link to="/testimonials">{lang === 'ar' ? 'قالوا عنه' : 'Testimonials'}</Link>
              </div>
              <div className="footer-col">
                <h3>{lang === 'ar' ? 'راشد الغنوشي' : 'Rached Ghannouchi'}</h3>
                <Link to="/quotes">{lang === 'ar' ? 'الاقتباسات' : 'Quotations'}</Link>
                <Link to="/achievements">{lang === 'ar' ? 'الإنجازات' : 'Achievements'}</Link>
                <Link to="/about">{lang === 'ar' ? 'عن الموقع' : 'About'}</Link>
              </div>
            </nav>
          </div>

          <div className="footer-bottom">
            <span>{lang === 'ar' ? '© 2026 راشد الغنوشي • الحامة — تونس' : '© 2026 Rached Ghannouchi • El Hamma — Tunisia'}</span>
            <span>{lang === 'ar' ? 'جميع الحقوق محفوظة للتوثيق البحثي والمعرفي' : 'All rights reserved for research and archival documentation'}</span>
          </div>
        </div>
      <PwaInstallButton lang={lang} />
      </footer>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><Shell /></BrowserRouter>;
}

