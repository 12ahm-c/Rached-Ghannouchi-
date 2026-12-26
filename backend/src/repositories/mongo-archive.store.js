import { ObjectId } from 'mongodb';
import { performance } from 'node:perf_hooks';
import { ArchiveDataUnavailableError } from '../services/archive-data.js';
import { enrichArchiveRecord, mapTimelineEra } from '../services/record-enricher.js';
import { getFeaturedPhotos, loadGalleryItems } from '../services/gallery-service.js';
import { createTopicCrossLinkResolver } from '../services/cross-link-service.js';
import { classifyMedia } from '../services/media-classification.js';

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const idOf = (value) => value?.toHexString?.() || String(value ?? '');
const COMMON_PUBLIC_FIELDS = [
  'source', 'sourceUrl', 'source_url', 'sourceName', 'source_name',
  'sourceRef', 'source_ref', 'sourceTitle', 'citation', 'citationUrl', 'citation_url',
  'reference', 'referenceUrl', 'reference_url', 'source_details',
];

// These fields are backed by the observed Atlas inventory and by fields consumed
// by the current archive view. New source fields require an explicit review here.
const PUBLIC_RECORD_FIELDS = Object.freeze({
  authoredBook: new Set([...COMMON_PUBLIC_FIELDS,
    'book_number', 'category', 'title', 'titleAr', 'titleEn', 'author', 'publication_year',
    'publisher', 'pages_volumes', 'download_link', 'download_url', 'overview', 'full_text',
    'cleanTitle', 'displayTitle', 'subjectCategory', 'publicationYear', 'pageCount',
    'downloadUrl', 'coverFileName', 'coverImage', 'coverImageUrl', 'imageVerified',
    'fullSummary', 'summary',
  ]),
  bookAbout: new Set([...COMMON_PUBLIC_FIELDS,
    'book_number', 'category', 'title', 'titleAr', 'titleEn', 'original_title', 'author',
    'publisher_year', 'language', 'summary', 'full_text', 'cleanTitle', 'displayTitle',
    'cleanCategory', 'originalTitle', 'publisher', 'publicationYear', 'analyticalFocus',
    'googleBooksUrl', 'scholarUrl',
  ]),
  quote: new Set([...COMMON_PUBLIC_FIELDS,
    'quote_number', 'group', 'title', 'quote_text', 'quoteText', 'source_book',
    'sourceBook', 'source_details', 'analysis', 'full_text', 'cleanTitle', 'displayTitle',
    'cleanGroup', 'year', 'pageNumber', 'fullQuoteContext',
  ]),
  topicPosition: new Set([...COMMON_PUBLIC_FIELDS,
    'topic_number', 'group', 'title', 'definition', 'position', 'sharia_grounding',
    'historical_context', 'approved_books', 'key_concepts', 'refutations',
    'consensus_national_aspect', 'impact_and_legacy', 'summary', 'full_text',
    'articles_and_writings', 'lectures_and_interviews', 'testimonials_on_topic',
    'cleanTitle', 'displayTitle', 'cleanGroup', 'shortDefinition', 'ghannouchiPosition',
    'relatedBooks', 'articlesAndWritings', 'lecturesAndInterviews', 'testimonialsOnTopic',
    'debatesAndCritiques', 'historicalApplication', 'keyQuotes', 'evolutionSummary',
    'sectionCount',
  ]),
  timelineEvent: new Set([...COMMON_PUBLIC_FIELDS,
    'event_number', 'phase', 'date_year', 'details', 'full_text', 'date', 'year',
    'cleanTitle', 'displayTitle', 'displayDate', 'eraKey', 'eraLabel', 'eraRange',
  ]),
  achievement: new Set([...COMMON_PUBLIC_FIELDS,
    'achievement_number', 'title', 'description', 'full_text', 'date', 'date_year', 'year',
    'cleanTitle', 'displayTitle', 'shortSummary', 'category',
  ]),
  testimonial: new Set([...COMMON_PUBLIC_FIELDS,
    'testimonial_number', 'person_name', 'role_title', 'testimonial_quote', 'full_text',
    'contributorName', 'contributorTitle', 'quoteExcerpt', 'fullTestimonial',
  ]),
  video: new Set([...COMMON_PUBLIC_FIELDS,
    'video_number', 'section', 'title', 'date', 'occasion', 'location', 'url', 'summary', 'description',
    'full_text', 'videoId', 'originalUrl', 'embedUrl', 'thumbnailUrl', 'channelName',
    'publishedAt', 'duration', 'category', 'language', 'relevanceType', 'relevanceReason',
    'embeddable', 'verificationStatus', 'mediaCategoryAr', 'mediaCategoryEn',
    'mediaCategoryKey', 'originalRecordId', 'originalRecordIds', 'discoveredAt',
    'cleanSection', 'year', 'sourceStatus',
  ]),
  supportiveVideo: new Set([...COMMON_PUBLIC_FIELDS,
    'video_number', 'category', 'title', 'description', 'summary', 'url', 'full_text', 'videoId',
    'youtubeVideoId', 'youtube_video_id', 'originalUrl', 'embedUrl', 'thumbnailUrl',
    'channelName', 'publishedAt', 'duration', 'language', 'relevanceType', 'relevanceReason',
    'embeddable', 'verificationStatus', 'mediaCategoryAr', 'mediaCategoryEn',
    'mediaCategoryKey', 'originalRecordId', 'originalRecordIds', 'discoveredAt',
    'cleanCategory', 'displayTitle', 'platform', 'sourceStatus',
  ]),
  article: new Set([...COMMON_PUBLIC_FIELDS,
    'title', 'subtitle', 'content', 'summary', 'datePublished', 'featuredImageUrl',
    'pdfUrl', 'slug', 'cleanTitle', 'displayTitle', 'displaySubtitle', 'cleanSummary',
    'summaryText', 'cleanContent', 'blocks', 'wordCount', 'readingMinutes', 'isoDate',
    'year', 'date', 'finalSourceUrl', 'sourceUrl', 'sourceName',
  ]),
  category: new Set([...COMMON_PUBLIC_FIELDS,
    'name', 'label', 'slug', 'description', 'group', 'count',
  ]),
  tag: new Set([...COMMON_PUBLIC_FIELDS,
    'name', 'label', 'slug', 'description', 'category',
  ]),
});

const PUBLIC_NESTED_FIELDS = Object.freeze({
  title: new Set(['ar', 'en']),
  subtitle: new Set(['ar', 'en']),
  content: new Set(['ar', 'en']),
  summary: new Set(['ar', 'en']),
  name: new Set(['ar', 'en']),
  description: new Set(['ar', 'en']),
  author: new Set(['ar', 'en']),
  publisher: new Set(['ar', 'en']),
  source: new Set(['ar', 'en', 'title', 'name', 'url', 'referenceUrl', 'reference_url', 'year', 'date', 'page', 'pageNumber', 'page_number', 'author', 'publisher']),
  source_details: new Set(['ar', 'en', 'title', 'name', 'url', 'referenceUrl', 'reference_url', 'year', 'date', 'page', 'pageNumber', 'page_number', 'author', 'publisher']),
  blocks: new Set(['type', 'text']),
});
const LOCALIZED_FIELDS = new Set(['ar', 'en']);

const toPublicValue = (value, fieldName) => {
  if (value instanceof Date) return value.toISOString();
  if (value instanceof ObjectId) return value.toHexString();
  if (Array.isArray(value)) return value.map((item) => toPublicValue(item, fieldName)).filter((item) => item !== undefined);
  if (value && typeof value === 'object') {
    const localizedOnly = Object.keys(value).length > 0 && Object.keys(value).every((key) => LOCALIZED_FIELDS.has(key));
    const allowedFields = PUBLIC_NESTED_FIELDS[fieldName] || (localizedOnly ? LOCALIZED_FIELDS : undefined);
    if (!allowedFields) return undefined;
    return Object.fromEntries(Object.entries(value)
      .filter(([key]) => allowedFields.has(key))
      .map(([key, nested]) => [key, toPublicValue(nested, key)])
      .filter(([, nested]) => nested !== undefined));
  }
  return value;
};

function publicRecord(document, type, href) {
  const allowedFields = PUBLIC_RECORD_FIELDS[type];
  if (!allowedFields) throw new TypeError(`No public field allowlist is defined for record type: ${type}`);
  const fields = Object.fromEntries(Object.entries(document)
    .filter(([key]) => allowedFields.has(key))
    .map(([key, value]) => [key, toPublicValue(value, key)])
    .filter(([, value]) => value !== undefined));
  const enriched = enrichArchiveRecord(fields, type);
  const mediaCategory = type === 'video' ? classifyMedia(enriched) : null;
  const approved = Object.fromEntries(Object.entries(enriched)
    .filter(([key]) => allowedFields.has(key))
    .map(([key, value]) => [key, toPublicValue(value, key)])
    .filter(([, value]) => value !== undefined));
  return { ...approved, ...(mediaCategory || {}), id: idOf(document._id), type, href };
}

function numericField(record, keys) {
  for (const key of keys) {
    const num = Number(record?.[key]);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return Number.MAX_SAFE_INTEGER;
}

function sortedRecords(records, { chronological = false, orderKeys = [] } = {}) {
  return [...records].sort((a, b) => {
    if (orderKeys.length) {
      const diff = numericField(a, orderKeys) - numericField(b, orderKeys);
      if (diff !== 0) return diff;
    }
    if (chronological) {
      const leftYear = Number(String(a.date_year || a.year || a.date || '').match(/(19[0-9]{2}|20[0-9]{2})/)?.[1] || 0);
      const rightYear = Number(String(b.date_year || b.year || b.date || '').match(/(19[0-9]{2}|20[0-9]{2})/)?.[1] || 0);
      if (leftYear && rightYear && leftYear !== rightYear) return leftYear - rightYear;
    }
    const left = String(a.datePublished || a.date || a.date_year || a.year || a.createdAt || a.eventDate || '');
    const right = String(b.datePublished || b.date || b.date_year || b.year || b.createdAt || b.eventDate || '');
    return right.localeCompare(left) || idOf(a._id).localeCompare(idOf(b._id));
  });
}

function interleaveQuotes(quotes) {
  const quotesByGroup = new Map();
  for (const q of quotes) {
    const g = q.cleanGroup || q.group || 'general';
    if (!quotesByGroup.has(g)) quotesByGroup.set(g, []);
    quotesByGroup.get(g).push(q);
  }
  const rotating = [];
  const queues = [...quotesByGroup.values()];
  let added = true;
  while (added) {
    added = false;
    for (const queue of queues) {
      if (queue.length > 0) {
        rotating.push(queue.shift());
        added = true;
      }
    }
  }
  return rotating.length > 0 ? rotating : quotes;
}

function createRelatedRecordSelector(records, keySelectors, limit = 6) {
  const indexesByKey = keySelectors.map(() => new Map());
  for (let index = 0; index < records.length; index += 1) {
    for (let selectorIndex = 0; selectorIndex < keySelectors.length; selectorIndex += 1) {
      const key = keySelectors[selectorIndex](records[index]);
      const buckets = indexesByKey[selectorIndex];
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(index);
    }
  }

  return (record, recordIndex) => {
    const lists = keySelectors.map((selector, index) => indexesByKey[index].get(selector(record)) || []);
    const offsets = lists.map(() => 0);
    const related = [];
    let lastIndex = -1;

    while (related.length < limit) {
      let nextIndex = Number.POSITIVE_INFINITY;
      for (let index = 0; index < lists.length; index += 1) {
        const candidate = lists[index][offsets[index]];
        if (candidate !== undefined && candidate < nextIndex) nextIndex = candidate;
      }
      if (!Number.isFinite(nextIndex)) break;
      for (let index = 0; index < lists.length; index += 1) {
        if (lists[index][offsets[index]] === nextIndex) offsets[index] += 1;
      }
      if (nextIndex === lastIndex) continue;
      lastIndex = nextIndex;
      if (nextIndex !== recordIndex && records[nextIndex].id !== record.id) related.push(records[nextIndex]);
    }
    return related;
  };
}

function stripHeavyArticleFields(item) {
  const { cleanContent, blocks, content, ...rest } = item;
  void cleanContent; void blocks; void content;
  return rest;
}

const ERA_ORDER = [
  { key: '1941-1968', range: '1941 — 1968', label: 'النشأة والتكوين الفلسفي', summary: 'الولادة في الحامة بالجنوب التونسي، والتعليم الزيتوني، ثم دراسة الفلسفة في دمشق وباريس.' },
  { key: '1969-1989', range: '1969 — 1989', label: 'تأسيس الاتجاه الإسلامي والمحاكمات', summary: 'العودة إلى تونس، إطلاق حركة الاتجاه الإسلامي، وسنوات السجن والمواجهة السياسية.' },
  { key: '1989-2011', range: '1989 — 2011', label: 'المنفى اللندني والنضج الفكري', summary: 'عقدان من الإقامة في لندن، والتأليف في الحريات العامة والحوار مع الجامعات العالمية.' },
  { key: '2011-2018', range: '2011 — 2018', label: 'العودة والتوافق الدستوري', summary: 'العودة بعد الثورة التونسية، وقيادة مسار التوافق الوطني لإقرار دستور 2014.' },
  { key: '2019-2021', range: '2019 — 2021', label: 'رئاسة البرلمان التونسي', summary: 'انتخابه رئيساً لمجلس نواب الشعب وتكريس التداول الديمقراطي السلمي.' },
  { key: '2021-present', range: '2021 — الآن', label: 'المعارضة والدفاع عن الشرعية', summary: 'مواجهة الأزمة الدستورية والدفاع عن استقلالية القضاء والشرعية الديمقراطية.' },
];

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes in-memory snapshot

export function createMongoArchiveStore(database, availableCollections, {
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  staleWhileRevalidateMs = 60_000,
  refreshRetryMs = 30_000,
  crossLinkResolverFactory = createTopicCrossLinkResolver,
} = {}) {
  if (![cacheTtlMs, staleWhileRevalidateMs, refreshRetryMs].every((value) => Number.isFinite(value) && value >= 0)) {
    throw new TypeError('Snapshot cache durations must be non-negative finite numbers.');
  }
  if (typeof crossLinkResolverFactory !== 'function') throw new TypeError('crossLinkResolverFactory must be a function.');
  const present = new Set(availableCollections);
  const choose = (...names) => names.find((name) => present.has(name));
  const requireCollection = (...names) => {
    const name = choose(...names);
    if (!name) throw new ArchiveDataUnavailableError();
    return name;
  };

  async function allFrom(name) {
    if (!name || !present.has(name)) return [];
    const startedAt = performance.now();
    try {
      const records = await database.collection(name).find({}).limit(10_000).toArray();
      collectionReads[name] = {
        durationMs: Number((performance.now() - startedAt).toFixed(1)),
        records: records.length,
      };
      return records;
    } catch (error) {
      collectionReads[name] = { durationMs: Number((performance.now() - startedAt).toFixed(1)), failed: true };
      throw error;
    }
  }

  let snapshot = null;
  let snapshotCreatedAt = 0;
  let inFlightSnapshot = null;
  let snapshotRetryAt = 0;
  let lastSnapshotRefreshError = null;
  let collectionReads = {};
  let snapshotBuildPhase = 'idle';

  async function buildSnapshot() {
    const buildStartedAt = performance.now();
    snapshotBuildPhase = 'mongo_read';
    collectionReads = {};
    const booksByCol = choose('books_by_ghannouchi', 'books');
    const booksAboutCol = choose('books_about_ghannouchi', 'books_about');
    const positionsCol = choose('topics_and_positions', 'articles');

    const [
      booksByRaw,
      booksAboutRaw,
      articlesRaw,
      quotesRaw,
      topicsRaw,
      timelineRaw,
      achievementsRaw,
      testimonialsRaw,
      videoArchiveRaw,
      supportiveVideosRaw,
      legacyVideosRaw,
      categoriesRaw,
      tagsRaw,
    ] = await Promise.all([
      allFrom(booksByCol),
      allFrom(booksAboutCol),
      present.has('articles') ? allFrom('articles') : Promise.resolve([]),
      allFrom('quotes'),
      positionsCol === 'topics_and_positions' ? allFrom('topics_and_positions') : Promise.resolve([]),
      allFrom('timeline'),
      allFrom('achievements'),
      allFrom('testimonials'),
      allFrom('video_archive'),
      allFrom('supportive_videos'),
      allFrom('videos'),
      allFrom('categories'),
      allFrom('tags'),
    ]);
    const mongoReadMs = performance.now() - buildStartedAt;
    snapshotBuildPhase = 'transform';
    const transformStartedAt = performance.now();
    const transformStages = {};
    let stageStartedAt = performance.now();

    const booksByRawFiltered = booksByCol === 'books'
      ? booksByRaw.filter((d) => /الغنوشي/i.test(String(d.author || '')))
      : booksByRaw;

    const booksAuthored = sortedRecords(
      booksByRawFiltered.map((d) => publicRecord(d, 'authoredBook', '/books')),
      { orderKeys: ['book_number'] },
    );
    const booksAbout = sortedRecords(
      booksAboutRaw.map((d) => publicRecord(d, 'bookAbout', '/books')),
      { orderKeys: ['book_number'] },
    );
    const articles = articlesRaw
      .map((d) => publicRecord(d, 'article', '/articles'))
      .sort((a, b) => String(b.isoDate || b.datePublished || '').localeCompare(String(a.isoDate || a.datePublished || '')));
    const articlesLite = articles.map(stripHeavyArticleFields);

    const quotes = sortedRecords(
      quotesRaw.map((d) => publicRecord(d, 'quote', '/quotes')),
      { orderKeys: ['quote_number'] },
    );
    const positions = positionsCol === 'topics_and_positions'
      ? sortedRecords(topicsRaw.map((d) => publicRecord(d, 'topicPosition', '/positions')), { orderKeys: ['topic_number'] })
      : articlesRaw.map((d) => publicRecord(d, 'article', '/positions'));

    const timeline = sortedRecords(
      timelineRaw.map((d) => publicRecord(d, 'timelineEvent', '/biography')),
      { chronological: true, orderKeys: ['event_number'] },
    );
    const achievements = sortedRecords(
      achievementsRaw.map((d) => publicRecord(d, 'achievement', '/achievements')),
      { orderKeys: ['achievement_number'] },
    );
    const testimonials = sortedRecords(
      testimonialsRaw.map((d) => publicRecord(d, 'testimonial', '/testimonials')),
      { orderKeys: ['testimonial_number'] },
    );
    const videoArchive = sortedRecords(
      videoArchiveRaw.map((d) => publicRecord(d, 'video', '/media')),
      { orderKeys: ['video_number'] },
    );
    const supportiveVideos = sortedRecords(
      supportiveVideosRaw.map((d) => publicRecord(d, 'supportiveVideo', '/media')),
      { orderKeys: ['video_number'] },
    );
    const legacyVideos = sortedRecords(
      legacyVideosRaw.map((d) => publicRecord(d, d.collection === 'supportive_videos' || (d.video_number && d.category) ? 'supportiveVideo' : 'video', '/media')),
      { orderKeys: ['video_number'] },
    );
    const allMedia = [...videoArchive, ...supportiveVideos, ...legacyVideos];
    transformStages.recordConversionMs = Number((performance.now() - stageStartedAt).toFixed(1));
    stageStartedAt = performance.now();

    // Pre-compute thought axes & timeline eras
    const axesMap = new Map();
    for (const topic of positions) {
      const key = topic.group || topic.cleanGroup || 'عام';
      const entry = axesMap.get(key) || {
        id: key,
        group: key,
        title: topic.cleanGroup || key,
        count: 0,
        summary: '',
        sampleTopicId: topic.id,
      };
      entry.count += 1;
      if (!entry.summary && topic.definition) entry.summary = topic.definition;
      axesMap.set(key, entry);
    }
    const thoughtAxes = [...axesMap.values()];

    const eraCounts = new Map();
    for (const ev of timeline) {
      const era = mapTimelineEra(ev.phase, ev.event_number);
      eraCounts.set(era.key, (eraCounts.get(era.key) || 0) + 1);
    }
    const timelineEras = ERA_ORDER.map((era) => ({
      ...era,
      count: eraCounts.get(era.key) || 0,
    }));

    const galleryItems = loadGalleryItems();
    const featuredPhotos = getFeaturedPhotos();
    const rotatingQuotes = interleaveQuotes(quotes);
    const featuredQuote = quotes.find((q) => q.sourceBook && q.quote_text?.length > 40) || quotes[0] || null;
    const spotlightMedia = supportiveVideos.find((v) => /youtube\.com\/watch/i.test(v.url || '')) || videoArchive[0] || supportiveVideos[0] || null;
    const featuredTestimonial = testimonials.find((t) => /إسبوزيتو|العلواني|بورغا|القرضاوي|المرزوقي/.test(String(t.person_name || ''))) || testimonials[0] || null;

    const homepagePayload = {
      stats: {
        booksAuthored: booksAuthored.length,
        booksAbout: booksAbout.length,
        articles: articles.length,
        totalBooks: booksAuthored.length + booksAbout.length,
        totalWrittenWorks: booksAuthored.length + booksAbout.length + articles.length,
        videoArchive: videoArchive.length,
        supportiveVideos: supportiveVideos.length,
        totalMedia: videoArchive.length + supportiveVideos.length + legacyVideos.length,
        quotes: quotes.length,
        testimonials: testimonials.length,
        positions: positions.length,
        timelineEvents: timeline.length,
        achievements: achievements.length,
        galleryPhotos: galleryItems.length,
      },
      featuredQuote,
      featuredQuotes: rotatingQuotes,
      spotlightMedia,
      latestMedia: [...supportiveVideos.slice(0, 3), ...videoArchive.slice(0, 3)].slice(0, 6),
      bibliographicHighlights: booksAuthored.slice(0, 6),
      booksAboutHighlights: booksAbout.slice(0, 6),
      recentArticles: articlesLite.slice(0, 6),
      latestArticles: positions.slice(0, 8),
      thoughtAxes,
      timelineEras,
      milestones: timeline.slice(0, 6),
      featuredTestimonial,
      featuredTestimonials: testimonials.slice(0, 6),
      achievementsHighlights: achievements.slice(0, 6),
      featuredPhotos,
    };
    transformStages.homepageMs = Number((performance.now() - stageStartedAt).toFixed(1));
    stageStartedAt = performance.now();

    // Pre-compute taxonomy
    let taxonomyPayload;
    if (present.has('categories') && present.has('tags')) {
      taxonomyPayload = {
        categories: categoriesRaw.map((r) => publicRecord(r, 'category', '/positions')),
        tags: tagsRaw.map((r) => publicRecord(r, 'tag', '/positions')),
      };
    } else {
      const groupCounts = new Map();
      for (const record of positions) {
        const g = String(record.group || '').trim();
        if (g) groupCounts.set(g, (groupCounts.get(g) || 0) + 1);
      }
      taxonomyPayload = {
        categories: [...groupCounts.entries()].map(([group, count]) => ({
          id: `group:${group}`,
          type: 'topicGroup',
          href: '/positions',
          group,
          count,
          name: { ar: group.replace(/\s*\([^)]*\)\s*$/, '') },
        })),
        tags: [],
        quoteGroups: [...new Set(quotes.map((d) => String(d.group || '').trim()).filter(Boolean))],
        booksByCategories: [...new Set(booksAuthored.map((d) => d.subjectCategory).filter(Boolean))],
        booksAboutCategories: [...new Set(booksAbout.map((d) => d.cleanCategory).filter(Boolean))],
        articleYears: [...new Set(articles.map((d) => d.year).filter((y) => /^[0-9]{4}$/.test(y)))].sort((a, b) => b.localeCompare(a)),
        mediaCategories: [...new Set([
          ...videoArchive.map((d) => d.cleanSection),
          ...supportiveVideos.map((d) => d.cleanCategory),
        ].filter(Boolean))],
        timelinePhases: [...new Set(timeline.map((d) => String(d.phase || '').trim()).filter(Boolean))],
        timelineEras: ERA_ORDER,
      };
    }
    transformStages.taxonomyMs = Number((performance.now() - stageStartedAt).toFixed(1));
    stageStartedAt = performance.now();

    // Pre-resolve position detail cross-links & backlinks from books
    const positionDetails = new Map();
    const bookBacklinks = new Map();
    const relatedPositionRecords = createRelatedRecordSelector(positions, [
      (item) => item.group,
      (item) => item.cleanGroup,
    ]);
    const resolveCrossLinks = positions.length > 0 && positionsCol === 'topics_and_positions'
      ? crossLinkResolverFactory({ booksBy: booksAuthored, articles, videos: allMedia })
      : null;
    for (let i = 0; i < positions.length; i += 1) {
      const item = positions[i];
      const links = resolveCrossLinks
        ? resolveCrossLinks(item)
        : { relatedBookLinks: [], explicitArticleLinks: [], relatedArticles: [], explicitLectureLinks: [], relatedVideos: [] };

      for (const bl of links.relatedBookLinks) {
        if (bl.matched && bl.bookId) {
          if (!bookBacklinks.has(bl.bookId)) bookBacklinks.set(bl.bookId, []);
          const list = bookBacklinks.get(bl.bookId);
          if (list.length < 8 && !list.some((t) => t.id === item.id)) {
            list.push({
              id: item.id,
              title: item.displayTitle || item.title,
              group: item.cleanGroup || item.group,
              definition: item.definition || '',
            });
          }
        }
      }

      const prev = i > 0 ? { id: positions[i - 1].id, title: positions[i - 1].displayTitle || positions[i - 1].title, group: positions[i - 1].cleanGroup || positions[i - 1].group } : null;
      const next = i < positions.length - 1 ? { id: positions[i + 1].id, title: positions[i + 1].displayTitle || positions[i + 1].title, group: positions[i + 1].cleanGroup || positions[i + 1].group } : null;
      const related = relatedPositionRecords(item, i)
        .map((other) => ({
          id: other.id,
          title: other.displayTitle || other.title,
          group: other.cleanGroup || other.group,
          definition: other.definition || '',
        }));

      positionDetails.set(item.id, { item: { ...item, ...links }, prev, next, related });
    }
    transformStages.crossLinksMs = Number((performance.now() - stageStartedAt).toFixed(1));
    stageStartedAt = performance.now();

    // Pre-build book details map
    const bookDetails = new Map();
    const indexBooks = (list) => {
      const compact = (other) => ({
        id: other.id,
        title: other.displayTitle || other.title,
        coverImage: other.coverImage || '',
        year: other.publicationYear || '',
      });
      for (let i = 0; i < list.length; i += 1) {
        const item = list[i];
        bookDetails.set(item.id, {
          item,
          prev: i > 0 ? compact(list[i - 1]) : null,
          next: i < list.length - 1 ? compact(list[i + 1]) : null,
          relatedTopics: bookBacklinks.get(item.id) || [],
        });
      }
    };
    indexBooks(booksAuthored);
    indexBooks(booksAbout);

    // Pre-build article details map
    const articleDetails = new Map();
    const compactArticle = (other) => ({
      id: other.id,
      title: other.displayTitle,
      date: other.isoDate,
      year: other.year,
      summary: other.cleanSummary,
      sourceName: other.sourceName,
      readingMinutes: other.readingMinutes,
    });
    const relatedArticleRecords = createRelatedRecordSelector(articles, [
      (item) => item.categoryId,
      (item) => item.year,
    ]);
    for (let i = 0; i < articles.length; i += 1) {
      const item = articles[i];
      const related = relatedArticleRecords(item, i)
        .map(compactArticle);
      articleDetails.set(item.id, {
        item: {
          id: item.id,
          title: item.displayTitle,
          subtitle: item.displaySubtitle,
          date: item.isoDate,
          year: item.year,
          sourceName: item.sourceName,
          sourceUrl: item.finalSourceUrl,
          readingMinutes: item.readingMinutes,
          wordCount: item.wordCount,
          summary: item.cleanSummary,
          blocks: item.blocks,
          pdfUrl: item.pdfUrl || '',
          featuredImageUrl: item.featuredImageUrl || '',
        },
        prev: i > 0 ? compactArticle(articles[i - 1]) : null,
        next: i < articles.length - 1 ? compactArticle(articles[i + 1]) : null,
        related,
      });
    }
    transformStages.detailMapsMs = Number((performance.now() - stageStartedAt).toFixed(1));
    stageStartedAt = performance.now();

    // Build searchable array once
    const searchPool = [
      ...positions,
      ...articlesLite,
      ...booksAuthored,
      ...booksAbout,
      ...quotes,
      ...timeline,
      ...achievements,
      ...testimonials,
      ...allMedia,
    ];
    transformStages.searchPoolMs = Number((performance.now() - stageStartedAt).toFixed(1));

    const snapshotData = {
      booksAuthored,
      booksAbout,
      articles,
      articlesLite,
      quotes,
      positions,
      positionsCol,
      timeline,
      achievements,
      testimonials,
      videoArchive,
      supportiveVideos,
      legacyVideos,
      allMedia,
      searchPool,
      homepagePayload,
      taxonomyPayload,
      positionDetails,
      bookDetails,
      articleDetails,
    };
    snapshotData.diagnostics = {
      mongoReadMs: Number(mongoReadMs.toFixed(1)),
      transformMs: Number((performance.now() - transformStartedAt).toFixed(1)),
      buildMs: Number((performance.now() - buildStartedAt).toFixed(1)),
      transformStages,
      collectionReads: { ...collectionReads },
    };
    snapshotBuildPhase = 'complete';
    return snapshotData;
  }

  function refreshSnapshot() {
    if (inFlightSnapshot) return inFlightSnapshot;
    const refreshStartedAt = performance.now();
    inFlightSnapshot = buildSnapshot()
      .then((built) => {
        snapshot = built;
        snapshotCreatedAt = Date.now();
        snapshotRetryAt = 0;
        lastSnapshotRefreshError = null;
        console.info(JSON.stringify({
          event: 'snapshot_refresh_succeeded',
          ...built.diagnostics,
        }));
        return built;
      })
      .catch((error) => {
        snapshotRetryAt = Date.now() + refreshRetryMs;
        lastSnapshotRefreshError = error;
        console.warn(JSON.stringify({
          event: 'snapshot_refresh_failed',
          phase: snapshotBuildPhase,
          durationMs: Number((performance.now() - refreshStartedAt).toFixed(1)),
          retryAfterMs: refreshRetryMs,
          errorName: error?.name || 'Error',
          collectionReads: { ...collectionReads },
          retainedPreviousSnapshot: Boolean(snapshot),
        }));
        throw error;
      })
      .finally(() => {
        inFlightSnapshot = null;
      });
    return inFlightSnapshot;
  }

  async function getSnapshot() {
    const now = Date.now();
    const snapshotAge = now - snapshotCreatedAt;
    if (snapshot && snapshotAge < cacheTtlMs) {
      return snapshot;
    }
    const staleLimitMs = cacheTtlMs + staleWhileRevalidateMs;
    // The existing snapshot is already the response currently served by the
    // API cache. Keep it available only for the configured stale window while
    // Mongo refreshes; after that, a failed refresh is returned as an error.
    if (snapshot && snapshotAge < staleLimitMs) {
      if (Date.now() >= snapshotRetryAt) void refreshSnapshot().catch(() => {});
      return snapshot;
    }
    if (inFlightSnapshot) return inFlightSnapshot;
    if (Date.now() < snapshotRetryAt) throw lastSnapshotRefreshError;
    return refreshSnapshot();
  }

  function containsText(value, query) {
    if (typeof value === 'string') return value.toLocaleLowerCase().includes(query);
    if (Array.isArray(value)) return value.some((item) => containsText(item, query));
    if (value && typeof value === 'object') return Object.values(value).some((item) => containsText(item, query));
    return false;
  }

  async function list(resource, options) {
    const { page, limit, filters = {} } = options;

    if (resource === 'positions') {
      requireCollection('topics_and_positions', 'articles');
      const snap = await getSnapshot();
      const filtered = snap.positions.filter((item) => {
        if (filters.category) {
          const re = new RegExp(escapeRegExp(filters.category), 'i');
          const target = snap.positionsCol === 'topics_and_positions' ? item.group : item.categoryId;
          if (!re.test(String(target || ''))) return false;
        }
        if (filters.tag) {
          if (snap.positionsCol === 'topics_and_positions') return false;
          const re = new RegExp(escapeRegExp(filters.tag), 'i');
          if (!re.test(String(item.tagIds || ''))) return false;
        }
        return true;
      });
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit), total: filtered.length };
    }

    if (resource === 'booksAuthored') {
      requireCollection('books_by_ghannouchi', 'books');
      const snap = await getSnapshot();
      const filtered = filters.category
        ? snap.booksAuthored.filter((item) => {
          const needle = String(filters.category).toLowerCase();
          return String(item.category || '').toLowerCase().includes(needle)
            || String(item.subjectCategory || '').toLowerCase().includes(needle);
        })
        : snap.booksAuthored;
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit), total: filtered.length };
    }

    if (resource === 'booksAbout') {
      requireCollection('books_about_ghannouchi', 'books_about');
      const snap = await getSnapshot();
      const filtered = filters.category
        ? snap.booksAbout.filter((item) => String(item.category || item.cleanCategory || '').toLowerCase().includes(String(filters.category).toLowerCase()))
        : snap.booksAbout;
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit), total: filtered.length };
    }

    if (resource === 'articles') {
      requireCollection('articles');
      const snap = await getSnapshot();
      const needle = filters.q ? String(filters.q).toLowerCase() : '';
      const filtered = snap.articles.filter((item) => {
        if (filters.year && String(item.year || '') !== String(filters.year)) return false;
        if (needle && !`${item.displayTitle} ${item.cleanSummary} ${item.cleanContent}`.toLowerCase().includes(needle)) return false;
        return true;
      });
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit).map(stripHeavyArticleFields), total: filtered.length };
    }

    if (resource === 'quotes') {
      requireCollection('quotes');
      const snap = await getSnapshot();
      const re = filters.theme ? new RegExp(escapeRegExp(filters.theme), 'i') : null;
      const filtered = re
        ? snap.quotes.filter((q) => re.test(String(q.theme || '')) || re.test(String(q.group || '')) || re.test(String(q.title || '')))
        : snap.quotes;
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit), total: filtered.length };
    }

    if (resource === 'timeline') {
      const snap = await getSnapshot();
      const needle = filters.phase ? String(filters.phase).toLowerCase() : '';
      const filtered = needle
        ? snap.timeline.filter((r) => [r.phase, r.eraKey, r.eraLabel, r.eraRange, r.details].some((v) => String(v || '').toLowerCase().includes(needle)))
        : snap.timeline;
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit), total: filtered.length };
    }

    if (resource === 'achievements') {
      const snap = await getSnapshot();
      const start = (page - 1) * limit;
      return { items: snap.achievements.slice(start, start + limit), total: snap.achievements.length };
    }

    if (resource === 'testimonials') {
      requireCollection('testimonials');
      const snap = await getSnapshot();
      const start = (page - 1) * limit;
      return { items: snap.testimonials.slice(start, start + limit), total: snap.testimonials.length };
    }

    if (resource === 'media') {
      const snap = await getSnapshot();
      const pool = filters.collection === 'video_archive'
        ? snap.videoArchive
        : filters.collection === 'supportive_videos'
          ? snap.supportiveVideos
          : snap.allMedia;
      const typeRe = filters.type && filters.type !== 'all' ? new RegExp(escapeRegExp(filters.type), 'i') : null;
      const needle = filters.q ? String(filters.q).trim().toLowerCase() : '';
      const filtered = pool.filter((r) => {
        const date = String(r.date || r.eventDate || r.year || '');
        if (filters.year && !date.includes(String(filters.year))) return false;
        const typeValues = [r.type, r.category, r.cleanCategory, r.section, r.cleanSection, r.mediaCategoryKey, r.mediaCategoryAr, r.mediaCategoryEn].filter((value) => value !== undefined && value !== null && value !== '');
        if (typeRe && !typeValues.some((value) => typeRe.test(String(value)))) return false;
        if (needle && !`${r.title || ''} ${r.displayTitle || ''} ${r.description || ''} ${r.summary || ''}`.toLowerCase().includes(needle)) return false;
        return true;
      });
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit), total: filtered.length };
    }

    throw new Error(`Unknown archive resource: ${resource}`);
  }

  async function homepage() {
    const snap = await getSnapshot();
    return snap.homepagePayload;
  }

  async function taxonomy() {
    const snap = await getSnapshot();
    return snap.taxonomyPayload;
  }

  async function search({ q, page, limit }) {
    const snap = await getSnapshot();
    const lower = q.toLocaleLowerCase();
    const matches = snap.searchPool.filter((record) => containsText(record, lower));
    const start = (page - 1) * limit;
    return { items: matches.slice(start, start + limit), total: matches.length };
  }

  async function getPositionById(id) {
    requireCollection('topics_and_positions', 'articles');
    const snap = await getSnapshot();
    return snap.positionDetails.get(String(id || '').trim()) || null;
  }

  async function getBookById(id) {
    const snap = await getSnapshot();
    return snap.bookDetails.get(String(id || '').trim()) || null;
  }

  async function getArticleById(id) {
    requireCollection('articles');
    const snap = await getSnapshot();
    return snap.articleDetails.get(String(id || '').trim()) || null;
  }

  async function warmUp() {
    await getSnapshot();
  }

  async function countCollection(...names) {
    const name = choose(...names);
    if (!name) return 0;
    return database.collection(name).countDocuments();
  }

  return {
    homepage,
    list,
    search,
    taxonomy,
    countCollection,
    getPositionById,
    getBookById,
    getArticleById,
    warmUp,
  };
}
