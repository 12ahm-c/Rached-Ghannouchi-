import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptArchiveRecord } from '../src/archive-view.js';

function field(view, label) {
  return view.detailSections.flatMap((section) => section.fields).find((item) => item.label === label)?.value;
}

test('authored-book cards and details map the stored record fields to a reader view', () => {
  const view = adaptArchiveRecord({
    _id: 'private-object-id', id: 'public-book-id', type: 'authoredBook',
    title: 'الحريات العامة في الدولة الإسلامية', category: 'الفكر السياسي', publication_year: 1993,
    pages_volumes: '367 صفحة', publisher: 'فولة بوك', download_link: 'https://archive.example/book.pdf',
    overview: 'دراسة في الحرية والديمقراطية.', full_text: 'تفاصيل موسعة عن موضوع الكتاب.',
    coverImage: '/covers/public-freedom.jpg', collection: 'books_by_ghannouchi', source_file: 'private.csv',
    debugToken: 'never-render-this',
  }, 'ar', 'books');

  assert.equal(view.kind, 'authoredBook');
  assert.equal(view.title, 'الحريات العامة في الدولة الإسلامية');
  assert.equal(view.image, '/covers/public-freedom.jpg');
  assert.equal(view.body, 'دراسة في الحرية والديمقراطية.');
  assert.deepEqual(view.metadata, [
    { label: 'التصنيف الموضوعي', value: 'الفكر السياسي' },
    { label: 'سنة النشر', value: '1993' },
  ]);
  assert.equal(field(view, 'المؤلف'), 'راشد الغنوشي');
  assert.equal(field(view, 'الصفحات / المجلدات'), '367 صفحة');
  assert.equal(field(view, 'الناشر / المصدر المعتمد'), 'فولة بوك');
  assert.equal(field(view, 'النبذة التعريفية'), 'تفاصيل موسعة عن موضوع الكتاب.');
  assert.equal(view.sourceUrl, 'https://archive.example/book.pdf');
  for (const internal of ['private-object-id', 'books_by_ghannouchi', 'private.csv', 'never-render-this']) {
    assert.equal(JSON.stringify(view).includes(internal), false);
  }
});

test('approved YouTube archive records use canonical embeds and thumbnails', () => {
  const record = {
    type: 'video', collection: 'video_archive', video_number: 8,
    title: 'Approved interview', videoId: 'UdTHl0goJOI',
    originalUrl: 'https://www.youtube.com/watch?v=UdTHl0goJOI',
    embedUrl: 'https://www.youtube-nocookie.com/embed/UdTHl0goJOI',
    thumbnailUrl: 'https://i.ytimg.com/vi/UdTHl0goJOI/maxresdefault.jpg',
    platform: 'youtube', embeddable: true,
  };
  const view = adaptArchiveRecord(record, 'en', 'media');

  assert.equal(view.kind, 'video');
  assert.equal(view.videoId, 'UdTHl0goJOI');
  assert.equal(view.sourceUrl, record.originalUrl);
  assert.equal(view.embedUrl, record.embedUrl);
  assert.equal(view.image, record.thumbnailUrl);
});

test('non-embeddable YouTube records keep an external fallback and no iframe URL', () => {
  const record = {
    type: 'video', collection: 'video_archive', video_number: 9,
    title: 'Restricted video', videoId: '3YHlYcl9BO8',
    originalUrl: 'https://www.youtube.com/watch?v=3YHlYcl9BO8',
    embedUrl: 'https://www.youtube-nocookie.com/embed/3YHlYcl9BO8',
    thumbnailUrl: 'https://i.ytimg.com/vi/3YHlYcl9BO8/sddefault.jpg',
    platform: 'youtube', embeddable: false,
  };
  const view = adaptArchiveRecord(record, 'en', 'media');

  assert.equal(view.embedUrl, '');
  assert.equal(view.sourceUrl, record.originalUrl);
});

test('books and studies about him show author, type, year, language, and analytical focus when present', () => {
  const view = adaptArchiveRecord({
    type: 'bookAbout', title: 'دراسة في فكر الغنوشي', original_title: 'A study of Ghannouchi',
    author: 'باحث جامعي', category: 'دراسة نقدية', publisher: 'جامعة تونس', publisher_year: '2018',
    language: 'العربية', summary: 'تحلل الدراسة تطور الفكر السياسي.',
    referenceUrl: 'https://archive.example/study', source_file: 'catalog.md',
  }, 'ar', 'books');
  assert.equal(view.title, 'دراسة في فكر الغنوشي');
  assert.equal(view.body, 'تحلل الدراسة تطور الفكر السياسي.');
  assert.deepEqual(view.metadata, [
    { label: 'المؤلف', value: 'باحث جامعي' },
    { label: 'نوع المادة', value: 'دراسة نقدية' },
    { label: 'سنة النشر', value: '2018' },
  ]);
  assert.equal(field(view, 'الناشر / المصدر المعتمد'), 'جامعة تونس');
  assert.equal(field(view, 'اللغة'), 'العربية');
  assert.equal(field(view, 'محاور الدراسة'), 'تحلل الدراسة تطور الفكر السياسي.');
  assert.equal(view.sourceUrl, 'https://archive.example/study');
  assert.equal(JSON.stringify(view).includes('catalog.md'), false);
});

test('historical and supporting media cards show their own reader fields and only embed known video providers', () => {
  const historical = adaptArchiveRecord({
    type: 'video', title: 'حوار تلفزيوني', section: 'مقابلات تلفزيونية', date: '2011', location: 'تونس',
    url: 'https://youtu.be/abcDEF12345', summary: 'يتناول الحوار المرحلة السياسية.', outlet: 'قناة إعلامية',
    linkedTopics: ['الديمقراطية'], collection: 'video_archive',
  }, 'ar', 'media');
  assert.equal(historical.title, 'حوار تلفزيوني');
  assert.deepEqual(historical.metadata, [
    { label: 'التصنيف الموضوعي', value: 'مقابلات تلفزيونية' },
    { label: 'تاريخ المناسبة', value: '2011' },
    { label: 'المكان', value: 'تونس' },
  ]);
  assert.equal(field(historical, 'القناة / المؤسسة الإعلامية'), 'قناة إعلامية');
  assert.equal(field(historical, 'الوصف والسياق'), 'يتناول الحوار المرحلة السياسية.');
  assert.equal(field(historical, 'المحاور الفكرية المرتبطة'), 'الديمقراطية');
  assert.equal(historical.embedUrl, 'https://www.youtube-nocookie.com/embed/abcDEF12345');

  const supportive = adaptArchiveRecord({
    type: 'supportiveVideo', title: 'ندوة دولية', category: 'ندوة', participants: ['باحث أول', 'باحث ثان'],
    description: 'نقاش أكاديمي حول التحولات السياسية.', date: '2020', platform: 'YouTube',
    url: 'javascript:alert(1)', collection: 'supportive_videos',
  }, 'ar', 'media');
  assert.equal(supportive.kind, 'supportiveVideo');
  assert.deepEqual(supportive.metadata, [
    { label: 'نوع المادة', value: 'ندوة' },
    { label: 'المتحدثون / المشاركون', value: 'باحث أول، باحث ثان' },
  ]);
  assert.equal(field(supportive, 'الوصف المعرفي'), 'نقاش أكاديمي حول التحولات السياسية.');
  assert.equal(field(supportive, 'تاريخ المناسبة'), '2020');
  assert.equal(supportive.sourceUrl, '');
  assert.equal(supportive.embedUrl, '');
});

test('quotation cards preserve the quote and expose citation context plus safe copy/share content', () => {
  const view = adaptArchiveRecord({
    type: 'quote', title: 'في الحرية', quote_text: 'الحرية أصل العمران', group: 'الفكر السياسي',
    source_book: 'الحريات العامة', analysis: 'يربط النص الحرية بمسؤولية المجتمع.', full_text: 'سياق أوسع للاقتباس.',
    source_details: { page: 112, year: 1993 }, bookLink: 'https://archive.example/book',
    collection: 'quotes', source_file: 'private-import.csv', __v: 8,
  }, 'ar');
  assert.equal(view.kind, 'quote');
  assert.equal(view.quoteText, 'الحرية أصل العمران');
  assert.deepEqual(view.metadata, [
    { label: 'المحور الفكري', value: 'الفكر السياسي' },
    { label: 'الكتاب / المرجع', value: 'الحريات العامة' },
  ]);
  assert.equal(field(view, 'سياق الاقتباس'), 'يربط النص الحرية بمسؤولية المجتمع.');
  assert.equal(field(view, 'رقم الصفحة'), '112');
  assert.equal(view.sourceUrl, 'https://archive.example/book');
  assert.equal(JSON.stringify(view).includes('private-import.csv'), false);
  assert.equal(JSON.stringify(view).includes('collection'), false);
});

test('testimonials show attribution, excerpt, and full text without inventing images or citations', () => {
  const view = adaptArchiveRecord({
    type: 'testimonial', person_name: 'شخصية أكاديمية', role_title: 'أستاذ جامعي',
    testimonial_quote: 'اقتباس موجز من الشهادة.', full_text: 'النص الكامل للشهادة بصيغة المتكلم.',
    source_file: 'testimonials.md', testimonial_number: 4,
  }, 'ar', 'testimonials');
  assert.equal(view.title, 'شخصية أكاديمية');
  assert.equal(view.body, 'اقتباس موجز من الشهادة.');
  assert.deepEqual(view.metadata, [{ label: 'الصفة أو المنصب', value: 'أستاذ جامعي' }]);
  assert.equal(field(view, 'نص الشهادة الكامل'), 'النص الكامل للشهادة بصيغة المتكلم.');
  assert.equal(view.image, '');
  assert.equal(field(view, 'المناسبة / المصدر'), undefined);
  assert.equal(JSON.stringify(view).includes('testimonials.md'), false);
});

test('positions show the definition on the card and the available analytical sections in the detail view', () => {
  const view = adaptArchiveRecord({
    type: 'topicPosition', topic_number: 7, title: 'الديمقراطية', group: 'الحكم والسياسة',
    definition: 'تعريف موجز للديمقراطية.', position: 'يرى أن التعددية أساس المشاركة.',
    sharia_grounding: 'تأصيل من المصدر.', approved_books: ['الحريات العامة'],
    refutations: 'مناقشة النقد الوارد.', historical_context: 'سياق تاريخي موثق.',
    key_concepts: ['التعددية'], impact_and_legacy: 'أثر فكري موثق.',
    collection: 'topics_and_positions', source_file: 'positions.md',
  }, 'ar', 'positions');
  assert.equal(view.title, 'الديمقراطية');
  assert.equal(view.body, 'تعريف موجز للديمقراطية.');
  assert.deepEqual(view.metadata, [{ label: 'المحور الرئيسي', value: 'الحكم والسياسة' }]);
  assert.equal(field(view, 'موقف راشد الغنوشي'), 'يرى أن التعددية أساس المشاركة.');
  assert.equal(field(view, 'التأصيل الشرعي'), 'تأصيل من المصدر.');
  assert.equal(field(view, 'الكتب والمؤلفات ذات الصلة'), 'الحريات العامة');
  assert.equal(field(view, 'النقاش والنقد'), 'مناقشة النقد الوارد.');
  assert.equal(field(view, 'السياق والتطبيق التاريخي'), 'سياق تاريخي موثق.');
  assert.equal(field(view, 'المفاهيم المفتاحية'), 'التعددية');
  assert.equal(field(view, 'الأثر والإرث'), 'أثر فكري موثق.');
  assert.equal(JSON.stringify(view).includes('topics_and_positions'), false);
});

test('timeline events and achievements use their own dates and available narrative fields', () => {
  const event = adaptArchiveRecord({
    type: 'timelineEvent', event_number: 12, date_year: '2011', phase: 'بعد الثورة',
    details: 'عاد إلى تونس بعد الثورة.', full_text: 'سرد تاريخي موسع.', linkedPositions: ['المشاركة السياسية'],
    href: '/biography', source_file: 'timeline.md',
  }, 'ar', 'biography');
  assert.equal(event.title, 'عاد إلى تونس بعد الثورة.');
  assert.deepEqual(event.metadata, [
    { label: 'السنة / التاريخ كما ورد', value: '2011' },
    { label: 'المرحلة التاريخية', value: 'بعد الثورة' },
  ]);
  assert.equal(field(event, 'السرد التاريخي'), 'سرد تاريخي موسع.');
  assert.equal(field(event, 'المواضيع والمواقف المرتبطة'), 'المشاركة السياسية');
  assert.equal(JSON.stringify(event).includes('timeline.md'), false);

  const achievement = adaptArchiveRecord({
    type: 'achievement', achievement_number: 2, title: 'صياغة الدستور', category: 'إنجاز دستوري',
    year: 2014, description: 'أثر دستوري موثق.', keyPartners: ['شريك وطني'], referenceDocuments: ['الدستور'],
  }, 'ar', 'biography');
  assert.equal(achievement.title, 'صياغة الدستور');
  assert.deepEqual(achievement.metadata, [
    { label: 'تصنيف الإنجاز', value: 'إنجاز دستوري' },
    { label: 'السنة / التاريخ كما ورد', value: '2014' },
  ]);
  assert.equal(field(achievement, 'الأثر التفصيلي'), 'أثر دستوري موثق.');
  assert.equal(field(achievement, 'الشركاء والأطراف'), 'شريك وطني');
  assert.equal(field(achievement, 'الوثائق المرجعية'), 'الدستور');
});

test('English presentation localizes labels and text, and invalid URLs or local machine paths are omitted', () => {
  const view = adaptArchiveRecord({
    type: 'testimonial', person_name: 'Amina', role_title: 'Professor',
    testimonial_quote: { ar: 'نص عربي', en: 'English statement' }, contributorImage: 'C:\\private\\portrait.jpg',
    url: 'data:text/html,unsafe', source_file: 'private.md',
  }, 'en');
  assert.equal(view.typeLabel, 'Testimonial');
  assert.equal(view.title, 'Amina');
  assert.equal(view.body, 'English statement');
  assert.deepEqual(view.metadata, [{ label: 'Role or title', value: 'Professor' }]);
  assert.equal(view.image, '');
  assert.equal(view.sourceUrl, '');
  assert.equal(JSON.stringify(view).includes('source_file'), false);
});
