import { getBookCoverUrl } from './book-cover-service.js';

/**
 * Non-destructive record enricher for the Rached Ghannouchi Archive.
 * Extracts structured metadata from raw `full_text` markdown fields in MongoDB
 * and removes markdown artifacts while preserving every original source field.
 */

const cleanMarkdown = (value = '') => String(value || '')
  .replace(/\\\./g, '.')
  .replace(/\\_/g, '_')
  .replace(/\*\*/g, '')
  .replace(/^\s*#{1,6}\s*/gm, '')
  .replace(/^\s*---+\s*$/gm, '')
  .trim();

const stripLeadingNumber = (value = '') => String(value || '')
  .replace(/\\\./g, '.')
  .replace(/^\s*(?:[0-9٠-٩]+)\s*[.):\-–—]\s*/, '')
  .replace(/^\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\s*/u, '')
  .trim();

const stripTrailingCount = (value = '') => String(value || '')
  .replace(/\s*\(\s*[0-9٠-٩]+\s*[^)]*\)\s*$/, '')
  .trim();

const cleanEmojiAndPrefix = (value = '') => stripTrailingCount(
  String(value || '')
    .replace(/\\\./g, '.')
    .replace(/^\s*(?:[0-9٠-٩]+\s*\.\s*)?/, '')
    .replace(/^\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}📌📚💬🎯✦]\s*/u, '')
    .replace(/^القسم\s+[^\s:]+\s*:\s*/, '')
    .trim(),
);

const firstMatch = (text, regex) => {
  const match = String(text || '').match(regex);
  return match?.[1] ? match[1].trim() : '';
};

const extractBulletValue = (text, labels) => {
  for (const label of labels) {
    const pattern = new RegExp(`[-*]\\s*(?:\\*\\*)?(?:[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}]\\s*)?${label}\\s*:?\\s*(?:\\*\\*)?\\s*(.+)$`, 'mu');
    const found = firstMatch(text, pattern);
    if (found) return found.trim();
  }
  return '';
};

const extractMarkdownLink = (value = '') => {
  const match = String(value || '').match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/i);
  if (match) return { label: match[1].trim(), url: match[2].trim() };
  const raw = String(value || '').match(/https?:\/\/\S+/i);
  return raw ? { label: '', url: raw[0].replace(/[),.;]+$/, '') } : { label: '', url: '' };
};

const isPlaceholderUrl = (value = '') => {
  const text = String(value || '').trim();
  if (!text) return true;
  if (/^https?:\/\//i.test(text)) return false;
  return true;
};

function extractBookByFields(doc) {
  const full = String(doc.full_text || '');
  const cleanTitle = stripLeadingNumber(doc.title || '');
  const rawCategory = extractBulletValue(full, ['التصنيف الموضوعي', 'التصنيف']);
  const publicationYear = doc.publication_year || extractBulletValue(full, ['سنة النشر', 'تاريخ النشر', 'السنة']);
  const pagesVolumes = doc.pages_volumes || extractBulletValue(full, ['عدد الصفحات', 'عدد الصفحات أو المجلدات', 'الصفحات']);
  const publisher = doc.publisher || extractBulletValue(full, ['المصدر المعتمد', 'الناشر', 'دار النشر']);
  const coverFileName = extractBulletValue(full, ['اسم ملف الغلاف المخصص', 'ملف الغلاف']).replace(/`/g, '').trim();
  const rawDownload = doc.download_link || extractBulletValue(full, ['رابط التحميل المباشر \\(Google Drive\\)', 'رابط التحميل المباشر', 'رابط التحميل', 'رابط التنزيل']);
  const parsedLink = extractMarkdownLink(rawDownload);
  const overviewMatch = full.match(/\*\*نبذة عن الكتاب:\*\*\s*([\s\S]*?)(?:\n\s*---|$)/);
  const overview = (doc.overview || overviewMatch?.[1] || '').trim();
  const fallbackCategory = rawCategory || cleanEmojiAndPrefix(doc.category || '');
  const bookYear = publicationYear.match(/[0-9٠-٩]{4}/)?.[0] || publicationYear;

  const localCoverUrl = getBookCoverUrl(doc.book_number);

  return {
    cleanTitle,
    title: doc.title,
    displayTitle: cleanTitle || doc.title,
    author: extractBulletValue(full, ['المؤلف']) || 'راشد الغنوشي',
    category: fallbackCategory || doc.category,
    subjectCategory: fallbackCategory,
    publication_year: bookYear || '',
    publicationYear: bookYear || '',
    publisher: publisher || '',
    pages_volumes: pagesVolumes || '',
    pageCount: pagesVolumes || '',
    download_link: parsedLink.url || '',
    downloadUrl: parsedLink.url || '',
    coverFileName: coverFileName || '',
    ...(localCoverUrl ? { coverImage: localCoverUrl, coverImageUrl: localCoverUrl, imageVerified: true } : {}),
    overview: cleanMarkdown(overview),
    fullSummary: cleanMarkdown(overview),
    summary: cleanMarkdown(overview),
  };
}

function extractBookAboutFields(doc) {
  const full = String(doc.full_text || '');
  const cleanTitle = stripLeadingNumber(doc.title || '');
  const cleanCategory = cleanEmojiAndPrefix(doc.category || '');
  const originalTitle = String(doc.original_title || extractBulletValue(full, ['العنوان الأصلي']) || '')
    .replace(/^\*+|\*+$/g, '')
    .trim();
  const author = doc.author || extractBulletValue(full, ['المؤلف']);
  const publisherYear = doc.publisher_year || extractBulletValue(full, ['الناشر وسنة الإصدار', 'الناشر وسنة النشر', 'بيانات النشر']);
  const language = doc.language || extractBulletValue(full, ['لغة الكتاب', 'اللغة']);
  const summaryMatch = full.match(/\*\*(?:النبذة التعريفية والأهمية الفكرية|النبذة التعريفية|ملخص الدراسة|الأهمية الفكرية):\*\*\s*\n?\s*>?\s*([\s\S]*?)(?:\n\s*---|$)/);
  const summary = (doc.summary || summaryMatch?.[1] || '')
    .replace(/^\s*>\s*/gm, '')
    .trim();
  const year = String(publisherYear || '').match(/([0-9]{4})/)?.[1] || '';

  const publisherYearClean = cleanMarkdown(publisherYear).replace(/\(\s*([0-9]{4})\s*\)\s*$/, '').trim();
  const lookupQuery = [originalTitle || cleanTitle, String(author || '').replace(/\([^)]*\)/g, '').trim()]
    .filter(Boolean)
    .join(' ')
    .trim();
  const googleBooksUrl = lookupQuery
    ? `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(lookupQuery)}`
    : '';
  const scholarUrl = lookupQuery
    ? `https://scholar.google.com/scholar?q=${encodeURIComponent(lookupQuery)}`
    : '';

  return {
    cleanTitle: cleanMarkdown(cleanTitle),
    displayTitle: cleanMarkdown(cleanTitle || doc.title),
    cleanCategory: cleanMarkdown(cleanCategory),
    category: cleanCategory || doc.category,
    original_title: originalTitle,
    originalTitle,
    author: cleanMarkdown(author || ''),
    publisher_year: publisherYear || '',
    publisher: publisherYearClean || publisherYear || '',
    publicationYear: year,
    language: cleanMarkdown(language || ''),
    summary: cleanMarkdown(summary),
    analyticalFocus: cleanMarkdown(summary),
    googleBooksUrl,
    scholarUrl,
  };
}

function extractQuoteFields(doc) {
  const full = String(doc.full_text || '');
  const cleanTitle = String(doc.title || '')
    .replace(/^\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}💬]\s*/u, '')
    .replace(/^اقتباس\s*#?[0-9٠-٩]+\s*:\s*/u, '')
    .trim();
  const cleanGroup = String(doc.group || '')
    .replace(/^(?:الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة)\s*:\s*/, '')
    .trim();
  const sourceLine = doc.source_details || extractBulletValue(full, ['المصدر والكتب', 'المصدر والكتاب', 'المصدر']);
  const italicBook = firstMatch(sourceLine, /\*([^*]+)\*/);
  const sourceBook = doc.source_book || italicBook || sourceLine.replace(/\([^)]*\)/g, '').trim();
  const sourceYear = firstMatch(sourceLine, /([0-9]{4})/);
  const pageNumber = firstMatch(sourceLine, /(?:ص|صفحة|p\.?)\s*[:.]?\s*([0-9٠-٩]+)/i);
  const analysis = doc.analysis || extractBulletValue(full, ['الأهمية والأبعاد الفكرية', 'الأبعاد الفكرية', 'التحليل', 'السياق']);

  return {
    cleanTitle: cleanTitle || doc.title,
    displayTitle: cleanTitle || doc.title,
    cleanGroup: cleanGroup || doc.group,
    quote_text: String(doc.quote_text || '').replace(/^[«"\s]+|[»"\s]+$/g, '').trim(),
    source_book: sourceBook.replace(/\*/g, '').trim(),
    sourceBook: sourceBook.replace(/\*/g, '').trim(),
    source_details: sourceLine.replace(/\*/g, '').trim(),
    year: sourceYear || '',
    pageNumber: pageNumber || '',
    analysis: cleanMarkdown(analysis),
    fullQuoteContext: cleanMarkdown(analysis),
  };
}

function parseNumberedSections(fullText) {
  const sections = {};
  const regex = /\*\*([0-9]+)\.\s*([^*]+?):\*\*\s*\n?([\s\S]*?)(?=\n\s*\*\*[0-9]+\.\s*|\n\s*---|$)/g;
  let match;
  while ((match = regex.exec(fullText)) !== null) {
    const key = match[2].trim();
    const value = match[3]
      .split('\n')
      .map((line) => line.replace(/^\s*[-*]\s*/, '').trim())
      .filter(Boolean)
      .join('\n');
    sections[key] = cleanMarkdown(value);
  }
  return sections;
}

function parseListItems(text = '') {
  return String(text || '')
    .split('\n')
    .map((line) => line.replace(/^\s*[-*]\s*/, '').trim())
    .filter(Boolean);
}

function extractTopicFields(doc) {
  const full = String(doc.full_text || '');
  const sections = parseNumberedSections(full);
  const cleanGroup = stripTrailingCount(doc.group || '');
  const pick = (...names) => {
    for (const name of names) {
      for (const [key, value] of Object.entries(sections)) {
        if (key.includes(name) && value) return value;
      }
    }
    return '';
  };

  const definition = doc.definition || pick('التعريف');
  const position = doc.position || pick('موقف راشد الغنوشي', 'موقفه');
  const relatedBooksText = pick('كتبه ومؤلفاته', 'الكتب');
  const articlesText = pick('مقالاته وكتاباته', 'مقالات');
  const lecturesText = pick('محاضراته وحواراته', 'محاضرات');
  const testimonialsOnTopic = pick('ماذا قال الآخرون', 'شهادات');
  const debatesAndCritiques = pick('النقاش والنقد', 'النقد');
  const historicalApplication = pick('موقفه في الممارسة والتاريخ', 'الممارسة');
  const keyQuotesText = pick('أبرز الاقتباسات', 'اقتباسات');
  const evolutionSummary = pick('الخلاصة والتطور', 'الخلاصة');
  const shariaGrounding = doc.sharia_grounding || pick('التأصيل الشرعي');
  const consensusNationalAspect = doc.consensus_national_aspect || pick('التوافق', 'الوطني');
  const impactAndLegacy = doc.impact_and_legacy || pick('الأثر والإرث', 'الأثر');

  return {
    cleanTitle: stripLeadingNumber(doc.title || ''),
    displayTitle: stripLeadingNumber(doc.title || '') || doc.title,
    cleanGroup: cleanGroup || doc.group,
    group: doc.group,
    definition: cleanMarkdown(definition),
    shortDefinition: cleanMarkdown(definition),
    position: cleanMarkdown(position),
    ghannouchiPosition: cleanMarkdown(position),
    sharia_grounding: cleanMarkdown(shariaGrounding),
    relatedBooks: parseListItems(relatedBooksText),
    approved_books: doc.approved_books || relatedBooksText,
    articlesAndWritings: parseListItems(articlesText),
    lecturesAndInterviews: parseListItems(lecturesText),
    testimonialsOnTopic: cleanMarkdown(testimonialsOnTopic),
    debatesAndCritiques: cleanMarkdown(debatesAndCritiques),
    refutations: doc.refutations || cleanMarkdown(debatesAndCritiques),
    historicalApplication: cleanMarkdown(historicalApplication),
    historical_context: doc.historical_context || cleanMarkdown(historicalApplication),
    keyQuotes: parseListItems(keyQuotesText),
    evolutionSummary: cleanMarkdown(evolutionSummary),
    summary: doc.summary || cleanMarkdown(evolutionSummary || definition),
    consensus_national_aspect: cleanMarkdown(consensusNationalAspect),
    impact_and_legacy: cleanMarkdown(impactAndLegacy),
    sectionCount: Object.keys(sections).length,
  };
}

function extractTimelineFields(doc) {
  const details = cleanMarkdown(doc.details || '');
  const extractedYear = doc.date_year || firstMatch(details, /\b(19[0-9]{2}|20[0-9]{2})\b/) || firstMatch(doc.phase || '', /(19[0-9]{2}|20[0-9]{2})/);
  const era = mapTimelineEra(doc.phase || '', doc.event_number);
  return {
    date_year: doc.date_year || '',
    displayDate: doc.date_year || extractedYear || '',
    phase: cleanMarkdown(doc.phase || ''),
    eraKey: era.key,
    eraLabel: era.label,
    eraRange: era.range,
    details,
    shortSummary: details,
    fullNarrative: details,
  };
}

export function mapTimelineEra(phase = '', eventNumber = 0) {
  const text = String(phase || '');
  const num = Number(eventNumber) || 0;
  if (/1941|الخمسينيات|الستينيات|الحامة|المشرق/.test(text) || (num >= 1 && num <= 10)) {
    return { key: '1941-1968', range: '1941 — 1968', label: 'النشأة والتكوين الفلسفي' };
  }
  if (/1970|1972|1981|1984|1987|الاتجاه الإسلامي|الجماعة الإسلامية|السجن/.test(text) || (num >= 11 && num <= 35)) {
    return { key: '1969-1989', range: '1969 — 1989', label: 'تأسيس الاتجاه الإسلامي والمحاكمات' };
  }
  if (/1989|1991|التسعينيات|المنفى|لندن|2010/.test(text) || (num >= 36 && num <= 55)) {
    return { key: '1989-2011', range: '1989 — 2011', label: 'المنفى اللندني والنضج الفكري' };
  }
  if (/2011|2012|2013|2014|2015|2016|2017|2018|الدستور|الثورة|التوافق/.test(text) || (num >= 56 && num <= 82)) {
    return { key: '2011-2018', range: '2011 — 2018', label: 'العودة والتوافق الدستوري' };
  }
  if (/2019|2020|البرلمان/.test(text) || (num >= 83 && num <= 91)) {
    return { key: '2019-2021', range: '2019 — 2021', label: 'رئاسة البرلمان التونسي' };
  }
  return { key: '2021-present', range: '2021 — الآن', label: 'المعارضة والدفاع عن الشرعية' };
}

function extractAchievementFields(doc) {
  const cleanTitle = cleanMarkdown(stripLeadingNumber(doc.title || '')).replace(/\*/g, '').trim();
  const cleanDescription = cleanMarkdown(stripLeadingNumber(doc.description || '')).replace(/\*/g, '').trim();
  const isDuplicate = !cleanDescription || cleanDescription === cleanTitle;
  const combined = `${cleanTitle} ${cleanDescription}`;
  let category = 'إنجاز فكري وسياسي';
  if (/دستور|الدستور|تأسيسي|قانون/.test(combined)) category = 'إنجاز دستوري';
  else if (/حوار|توافق|سلمي|السلم|مصالحة|أزمة|وطني/.test(combined)) category = 'التوافق الوطني';
  else if (/برلمان|مجلس نواب|رئاسة|انتخاب/.test(combined)) category = 'مؤسسات وديمقراطية';
  else if (/كتاب|مؤلف|تأليف|مؤلفات|حريات|فلسفة|أكاديمي|جامعة/.test(combined)) category = 'فكر وتأليف';
  else if (/دولي|جائزة|تشاتام|عالمي|فورين بوليسي|تايم|نوبل/.test(combined)) category = 'اعتراف دولي';
  else if (/نهضة|حركة|تخصص|حزب|شباب|مرأة/.test(combined)) category = 'بناء مؤسسي وحزبي';

  return {
    cleanTitle,
    displayTitle: cleanTitle || cleanMarkdown(doc.title || ''),
    title: cleanTitle || cleanMarkdown(doc.title || ''),
    description: isDuplicate ? '' : cleanDescription,
    shortSummary: isDuplicate ? '' : cleanDescription,
    category,
    year: firstMatch(combined, /\b(19[0-9]{2}|20[0-9]{2})\b/) || '',
  };
}

function extractTestimonialFields(doc) {
  const quote = String(doc.testimonial_quote || '')
    .replace(/^[«"\s]+|[»"\s]+$/g, '')
    .trim();
  return {
    person_name: stripLeadingNumber(doc.person_name || ''),
    contributorName: stripLeadingNumber(doc.person_name || ''),
    role_title: cleanMarkdown(doc.role_title || ''),
    contributorTitle: cleanMarkdown(doc.role_title || ''),
    testimonial_quote: quote,
    quoteExcerpt: quote,
    fullTestimonial: quote,
  };
}

function extractVideoArchiveFields(doc) {
  const cleanSection = cleanEmojiAndPrefix(doc.section || '');
  const rawUrl = String(doc.url || '').trim();
  const validUrl = isPlaceholderUrl(rawUrl) ? '' : rawUrl;
  const year = firstMatch(doc.date || '', /(19[0-9]{2}|20[0-9]{2})/);
  return {
    cleanSection: cleanSection || doc.section,
    category: cleanSection || doc.section,
    title: cleanMarkdown(doc.title || '').replace(/_/g, ' '),
    date: doc.date || '',
    year: year || '',
    occasion: cleanMarkdown(doc.occasion || ''),
    location: cleanMarkdown(doc.location || ''),
    url: validUrl,
    sourceStatus: validUrl ? 'external' : 'archival',
    summary: cleanMarkdown(doc.summary || ''),
  };
}

function extractSupportiveVideoFields(doc) {
  const cleanCategory = cleanEmojiAndPrefix(doc.category || '');
  const cleanTitle = stripLeadingNumber(doc.title || '');
  const rawUrl = String(doc.url || '').trim();
  const validUrl = isPlaceholderUrl(rawUrl) ? '' : rawUrl;
  return {
    cleanCategory: cleanCategory || doc.category,
    category: cleanCategory || doc.category,
    title: cleanTitle || doc.title,
    displayTitle: cleanTitle || doc.title,
    description: cleanMarkdown(doc.description || ''),
    url: validUrl,
    platform: /youtube/i.test(validUrl) ? 'YouTube' : /facebook/i.test(validUrl) ? 'Facebook' : /instagram/i.test(validUrl) ? 'Instagram' : '',
    sourceStatus: validUrl ? 'external' : 'archival',
  };
}

function cleanArticleScrapedText(raw = '') {
  let text = String(raw || '').replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');
  // Remove leading Al Jazeera share header block
  text = text.replace(
    /^\s*Published On\s+[\d/.-]+\s*\n[\d/.-]*\s*\n?حفظ\s*\n?انقر هنا للمشاركة على وسائل التواصل الاجتماعي\s*\n?share-nodes\s*\n?شارِكْ\s*\n?(?:facebook|x|twitter|whatsapp(?:-stroke)?|copylink|\s)+\n+/i,
    '',
  );
  // Fallback removal of leftover share header lines at start
  const noiseLine = /^(?:Published On\s+[\d/.-]+|[\d]{1,2}\/[\d]{1,2}\/[\d]{4}|حفظ|انقر هنا للمشاركة.*|share-nodes|شارِكْ|facebook|x|whatsapp-stroke|copylink|إعلان|ا)$/i;
  const lines = text.split('\n');
  while (lines.length && (!lines[0].trim() || noiseLine.test(lines[0].trim()))) {
    lines.shift();
  }
  while (lines.length && (!lines[lines.length - 1].trim() || noiseLine.test(lines[lines.length - 1].trim()))) {
    lines.pop();
  }
  return lines.join('\n').trim();
}

function parseArticleBlocks(cleanedText = '') {
  const lines = String(cleanedText || '').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Standalone quote block: "\n...\n"
    if (trimmed === '"' || trimmed === '«') {
      const quoteLines = [];
      i += 1;
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur === '"' || cur === '»') {
          i += 1;
          break;
        }
        if (cur) quoteLines.push(cur);
        i += 1;
      }
      const quoteText = quoteLines.join(' ').trim();
      if (quoteText) blocks.push({ type: 'quote', text: quoteText });
      continue;
    }

    // Short numbered heading line (e.g. "1- عنوان قصير" or "أولا: ...")
    if (/^(?:[0-9٠-٩]+\s*[-–.)]|أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا)\s*[:\-–]?/.test(trimmed) && trimmed.length <= 100 && !/[.؟!]$/.test(trimmed)) {
      blocks.push({ type: 'heading', text: trimmed });
      i += 1;
      continue;
    }

    blocks.push({ type: 'paragraph', text: trimmed });
    i += 1;
  }

  return blocks;
}

function sourceNameFromUrl(url = '') {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    if (host.includes('aljazeera.net')) return 'الجزيرة نت';
    return host;
  } catch {
    return '';
  }
}

function extractArticleFields(doc) {
  const titleText = typeof doc.title === 'object' ? (doc.title.ar || doc.title.en || '') : String(doc.title || '');
  const rawSubtitle = typeof doc.subtitle === 'object' ? (doc.subtitle.ar || doc.subtitle.en || '') : String(doc.subtitle || '');
  // Guard against scraped article where full body landed in subtitle.ar
  const cleanSubtitle = rawSubtitle.trim().length > 0 && rawSubtitle.trim().length <= 220 ? rawSubtitle.trim() : '';
  const rawContent = typeof doc.content === 'object' ? (doc.content.ar || doc.content.en || '') : String(doc.content || '');
  const cleanContent = cleanArticleScrapedText(rawContent);
  const blocks = parseArticleBlocks(cleanContent);
  const rawSummary = typeof doc.summary === 'object' ? (doc.summary.ar || doc.summary.en || '') : String(doc.summary || '');
  const firstParagraph = blocks.find((b) => b.type === 'paragraph' && b.text.length > 40)?.text || blocks[0]?.text || '';
  const excerptSource = (rawSummary.trim() || firstParagraph).replace(/\s+/g, ' ').trim();
  const excerpt = excerptSource.length <= 230
    ? excerptSource
    : `${excerptSource.slice(0, excerptSource.lastIndexOf(' ', 225) > 150 ? excerptSource.lastIndexOf(' ', 225) : 225).trim()}…`;
  const wordCount = cleanContent.split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(wordCount / 190));
  const dateRaw = String(doc.datePublished || '').trim();
  const isoDate = dateRaw ? dateRaw.slice(0, 10) : '';
  const year = isoDate.match(/^([0-9]{4})/)?.[1] || '';
  const finalSourceUrl = String(doc.sourceUrl || doc.source || '').trim();
  const sourceName = sourceNameFromUrl(finalSourceUrl);

  return {
    displayTitle: titleText.trim(),
    titleText: titleText.trim(),
    displaySubtitle: cleanSubtitle,
    cleanSummary: excerpt,
    summaryText: excerpt,
    cleanContent,
    blocks,
    wordCount,
    readingMinutes,
    isoDate,
    year,
    date: isoDate,
    finalSourceUrl,
    sourceUrl: finalSourceUrl,
    sourceName,
  };
}

export function enrichArchiveRecord(doc, type) {
  if (!doc || typeof doc !== 'object') return doc;
  let extra = {};
  switch (type) {
    case 'authoredBook':
      extra = extractBookByFields(doc);
      break;
    case 'bookAbout':
      extra = extractBookAboutFields(doc);
      break;
    case 'quote':
      extra = extractQuoteFields(doc);
      break;
    case 'topicPosition':
      extra = extractTopicFields(doc);
      break;
    case 'timelineEvent':
      extra = extractTimelineFields(doc);
      break;
    case 'achievement':
      extra = extractAchievementFields(doc);
      break;
    case 'testimonial':
      extra = extractTestimonialFields(doc);
      break;
    case 'video':
      extra = extractVideoArchiveFields(doc);
      break;
    case 'supportiveVideo':
      extra = extractSupportiveVideoFields(doc);
      break;
    case 'article':
      extra = extractArticleFields(doc);
      break;
    default:
      extra = {};
  }
  return { ...doc, ...extra };
}
