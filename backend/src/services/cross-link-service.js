/**
 * Arabic text normalizer and cross-dataset reference resolver.
 * Links topics_and_positions items to actual records in books_by_ghannouchi,
 * books_about_ghannouchi, articles, video_archive, and supportive_videos.
 */

const STOP_WORDS = new Set([
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'بين', 'حول', 'عند', 'أو', 'او', 'و', 'ثم',
  'هذا', 'هذه', 'ذلك', 'تلك', 'التي', 'الذي', 'الذين', 'ما', 'لا', 'لم', 'لن', 'هل', 'كيف',
  'فكر', 'راشد', 'الغنوشي', 'الشيخ', 'الأستاذ', 'الاستاذ', 'قضية', 'مسألة', 'مسالة', 'موضوع',
  'مفهوم', 'مقاربة', 'رؤية', 'موقف', 'دور', 'دراسة', 'كتاب', 'كتب', 'مقال', 'مقالات', 'محاضرة',
  'محاضرات', 'حوار', 'حوارات', 'ندوة', 'ندوات', 'كلمة', 'كلمات', 'تونس', 'الإسلامي', 'الاسلامي',
  'الإسلام', 'الاسلام', 'الإسلامية', 'الاسلامية', 'المعاصر', 'المعاصرة', 'السياسي', 'السياسية',
  'الفكر', 'الفكرية', 'الوطني', 'الوطنية', 'العالم', 'العالمية', 'تجاه', 'ضد', 'نحو', 'بعد', 'قبل',
]);

export function normalizeArabic(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u0617-\u061A\u064B-\u0652\u0670]/g, '') // diacritics
    .replace(/ـ/g, '') // tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\([^)]*\)/g, ' ') // strip years/parentheticals
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAlPrefix(word = '') {
  return word.length > 4 && word.startsWith('ال') ? word.slice(2) : word;
}

export function extractKeywords(text = '') {
  const normalized = normalizeArabic(text);
  const words = normalized.split(' ').filter(Boolean);
  const result = [];
  for (const word of words) {
    if (word.length < 3) continue;
    const bare = stripAlPrefix(word);
    if (STOP_WORDS.has(word) || STOP_WORDS.has(bare)) continue;
    if (!result.includes(bare)) result.push(bare);
  }
  return result;
}

function buildBookIndex(books = []) {
  return books.map((book) => {
    const title = book.displayTitle || book.title || '';
    const normTitle = normalizeArabic(title);
    const shortTitle = normalizeArabic(title.split(':')[0] || title);
    const words = normTitle.split(' ').filter((w) => w.length >= 2).map(stripAlPrefix);
    return {
      id: book.id,
      title,
      normTitle,
      shortTitle,
      words,
      wordSet: new Set(words),
      year: book.publicationYear || '',
      coverImage: book.coverImage || '',
      kind: book.type || 'authoredBook',
    };
  });
}

export function matchBookReference(referenceText, bookIndex) {
  const raw = String(referenceText || '').trim();
  const normRef = normalizeArabic(raw);
  if (!normRef) return null;

  // 1. Exact or substring match against full title or part before colon
  const refPrefix = normalizeArabic(raw.split(':')[0] || raw);
  const refWords = normRef.split(' ').filter((w) => w.length >= 3).map(stripAlPrefix);
  let best = null;
  let bestScore = 0;

  for (const book of bookIndex) {
    let score = 0;
    if (book.normTitle === normRef || book.shortTitle === normRef) {
      score = 100;
    } else if (refPrefix.length >= 5 && (book.normTitle === refPrefix || book.shortTitle === refPrefix)) {
      score = 95;
    } else if (normRef.length >= 6 && book.normTitle.includes(normRef)) {
      score = 85 + Math.min(10, normRef.length / 4);
    } else if (book.shortTitle.length >= 6 && normRef.includes(book.shortTitle)) {
      score = 80 + Math.min(10, book.shortTitle.length / 4);
    } else if (refPrefix.length >= 6 && book.normTitle.includes(refPrefix)) {
      score = 76;
    } else {
      // Token overlap (strip "ال" prefix)
      if (refWords.length >= 2) {
        const hits = refWords.filter((w) => book.wordSet.has(w)).length;
        const ratio = hits / refWords.length;
        if (hits >= 2 && ratio >= 0.7) {
          score = 60 + ratio * 20;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = book;
    }
  }

  return bestScore >= 68 ? best : null;
}

function buildContentIndex(records, getTitle, getBody, extraOf) {
  return records.map((rec) => {
    const title = getTitle(rec);
    const body = getBody(rec);
    const normTitle = normalizeArabic(title);
    const normBody = normalizeArabic(body).slice(0, 1200);
    const titleWords = new Set(normTitle.split(' ').filter((w) => w.length >= 3).map(stripAlPrefix));
    return {
      rec,
      title,
      normTitle,
      normBody,
      titleWords,
      extra: extraOf(rec),
    };
  });
}

function findRelatedFromIndex(topicTitle, extraText, index, limit = 5) {
  const titleKeywords = extractKeywords(topicTitle);
  const secondaryKeywords = extractKeywords(extraText).filter((k) => !titleKeywords.includes(k)).slice(0, 6);
  if (titleKeywords.length === 0 && secondaryKeywords.length === 0) return [];

  const scored = [];
  for (const entry of index) {
    let score = 0;
    let strongHit = false;
    for (const kw of titleKeywords) {
      if (entry.titleWords.has(kw)) {
        score += 8;
        strongHit = true;
      } else if (entry.normTitle.includes(kw)) {
        score += 6;
        strongHit = true;
      } else if (entry.normBody.includes(kw)) {
        score += 3;
        strongHit = true;
      }
    }
    for (const kw of secondaryKeywords) {
      if (entry.titleWords.has(kw)) {
        score += 3;
      } else if (entry.normTitle.includes(kw)) {
        score += 2;
      } else if (entry.normBody.includes(kw)) {
        score += 1;
      }
    }
    if (score >= 4 || (strongHit && score >= 3)) {
      scored.push({ score, entry });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(({ entry }) => entry.extra);
}

export function resolveTopicCrossLinks({
  topic,
  booksBy = [],
  articles = [],
  videos = [],
  indexes = null,
}) {
  const bookIndex = indexes?.bookIndex || buildBookIndex(booksBy);
  const topicTitle = topic.displayTitle || topic.title || '';

  // 1. Resolve related books listed in the topic
  const relatedBookLinks = (topic.relatedBooks || []).map((label) => {
    const matched = matchBookReference(label, bookIndex);
    return {
      label,
      matched: Boolean(matched),
      href: matched ? `/books/${encodeURIComponent(matched.id)}` : null,
      bookId: matched?.id || null,
      title: matched?.title || label,
      coverImage: matched?.coverImage || '',
      year: matched?.year || '',
    };
  });

  // 2. Match explicit article mentions AND discover related real articles from MongoDB
  const articleIndex = indexes?.articleIndex || buildContentIndex(
    articles,
    (a) => a.displayTitle || a.titleText || '',
    (a) => `${a.cleanSummary || ''} ${a.cleanContent || ''}`,
    (a) => ({
      id: a.id,
      title: a.displayTitle || a.titleText || '',
      date: a.isoDate || '',
      sourceName: a.sourceName || '',
      readingMinutes: a.readingMinutes || 0,
      href: `/articles/${encodeURIComponent(a.id)}`,
    }),
  );

  const explicitArticleLinks = (topic.articlesAndWritings || []).map((label) => {
    const normLabel = normalizeArabic(label);
    const matched = articleIndex.find((entry) => entry.normTitle && (entry.normTitle === normLabel || (normLabel.length >= 10 && entry.normTitle.includes(normLabel))));
    return {
      label,
      matched: Boolean(matched),
      href: matched ? matched.extra.href : null,
      articleId: matched?.extra.id || null,
      title: matched?.extra.title || label,
      date: matched?.extra.date || '',
      sourceName: matched?.extra.sourceName || '',
    };
  });

  const topicContextText = `${topic.cleanGroup || ''} ${(topic.articlesAndWritings || []).join(' ')}`;
  const relatedArticles = findRelatedFromIndex(topicTitle, topicContextText, articleIndex, 5);

  // 3. Match explicit lecture mentions AND discover related real videos from MongoDB
  const videoIndex = indexes?.videoIndex || buildContentIndex(
    videos,
    (v) => v.displayTitle || v.title || '',
    (v) => `${v.description || ''} ${v.summary || ''} ${v.occasion || ''}`,
    (v) => ({
      id: v.id,
      title: v.displayTitle || v.title || '',
      date: v.date || v.year || '',
      category: v.cleanCategory || v.cleanSection || v.category || '',
      url: v.url || '',
      href: `/media?q=${encodeURIComponent((v.displayTitle || v.title || '').slice(0, 50))}`,
    }),
  );

  const explicitLectureLinks = (topic.lecturesAndInterviews || []).map((label) => {
    const normLabel = normalizeArabic(label);
    const matched = videoIndex.find((entry) => entry.normTitle && (entry.normTitle === normLabel || (normLabel.length >= 10 && entry.normTitle.includes(normLabel))));
    return {
      label,
      matched: Boolean(matched),
      href: matched ? matched.extra.href : null,
      videoId: matched?.extra.id || null,
      title: matched?.extra.title || label,
      url: matched?.extra.url || '',
    };
  });

  const lectureContextText = `${topic.cleanGroup || ''} ${(topic.lecturesAndInterviews || []).join(' ')}`;
  const relatedVideos = findRelatedFromIndex(topicTitle, lectureContextText, videoIndex, 5);

  return {
    relatedBookLinks,
    explicitArticleLinks,
    relatedArticles,
    explicitLectureLinks,
    relatedVideos,
  };
}

export function createTopicCrossLinkResolver({ booksBy = [], articles = [], videos = [] } = {}) {
  const indexes = {
    bookIndex: buildBookIndex(booksBy),
    articleIndex: buildContentIndex(
      articles,
      (a) => a.displayTitle || a.titleText || '',
      (a) => `${a.cleanSummary || ''} ${a.cleanContent || ''}`,
      (a) => ({
        id: a.id,
        title: a.displayTitle || a.titleText || '',
        date: a.isoDate || '',
        sourceName: a.sourceName || '',
        readingMinutes: a.readingMinutes || 0,
        href: `/articles/${encodeURIComponent(a.id)}`,
      }),
    ),
    videoIndex: buildContentIndex(
      videos,
      (v) => v.displayTitle || v.title || '',
      (v) => `${v.description || ''} ${v.summary || ''} ${v.occasion || ''}`,
      (v) => ({
        id: v.id,
        title: v.displayTitle || v.title || '',
        date: v.date || v.year || '',
        category: v.cleanCategory || v.cleanSection || v.category || '',
        url: v.url || '',
        href: `/media?q=${encodeURIComponent((v.displayTitle || v.title || '').slice(0, 50))}`,
      }),
    ),
  };

  return (topic) => resolveTopicCrossLinks({ topic, indexes });
}
