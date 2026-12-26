import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { createMongoArchiveStore } from '../src/repositories/mongo-archive.store.js';
import { resolveTopicCrossLinks } from '../src/services/cross-link-service.js';
import { ArchiveDataUnavailableError } from '../src/services/archive-data.js';

function memoryDatabase(records) {
  return {
    collection(name) {
      const items = records[name] || [];
      return {
        async countDocuments() { return items.length; },
        find() {
          return {
            sort() { return this; },
            skip() { return this; },
            limit() { return this; },
            async toArray() { return items; },
          };
        },
      };
    },
  };
}

test('topic position DTO preserves approved public fields and drops private or unknown fields', async () => {
  const topic = {
    _id: new ObjectId(), collection: 'topics_and_positions', source_file: 'archive.csv',
    topic_number: 7, group: 'thought', title: 'Example topic', definition: 'Definition',
    position: 'Position', private_note: 'internal-only',
    nested: { source: 'archive', active: false },
  };
  const store = createMongoArchiveStore(memoryDatabase({ topics_and_positions: [topic] }), ['topics_and_positions']);
  const result = await store.list('positions', { page: 1, limit: 20 });
  const row = result.items[0];
  assert.equal(row.id, topic._id.toHexString());
  for (const field of ['topic_number', 'group', 'title', 'definition', 'position']) {
    assert.ok(field in row, `Missing approved source field ${field}`);
  }
  assert.equal('source_file' in row, false);
  assert.equal('private_note' in row, false);
  assert.equal('nested' in row, false);
  assert.equal(row.type, 'topicPosition');
});

test('article DTO keeps localized reader content while filtering nested and top-level metadata', async () => {
  const article = {
    _id: 'article-1',
    title: { ar: 'عنوان عربي', en: 'English title', adminOnly: 'internal' },
    subtitle: { ar: 'عنوان فرعي' },
    content: { ar: 'نص المقال', en: 'Article text', internal: 'private' },
    summary: { ar: 'ملخص' },
    datePublished: '2024-01-02',
    sourceUrl: 'https://example.org/article',
    authorId: 'internal-author-id',
    categoryId: 'internal-category-id',
    tagIds: ['internal-tag-id'],
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
  };
  const store = createMongoArchiveStore(memoryDatabase({ articles: [article] }), ['articles']);
  const list = await store.list('articles', { page: 1, limit: 10 });
  const row = list.items[0];
  assert.equal(row.title.ar, 'عنوان عربي');
  assert.equal(row.title.en, 'English title');
  assert.equal('adminOnly' in row.title, false);
  assert.equal(row.displayTitle, 'عنوان عربي');
  for (const field of ['authorId', 'categoryId', 'tagIds', 'createdAt']) {
    assert.equal(field in row, false, `Unexpected internal field ${field}`);
  }
  const detail = await store.getArticleById('article-1');
  assert.equal(detail.item.title, 'عنوان عربي');
  assert.equal(detail.item.blocks[0].text, 'نص المقال');
  assert.equal('adminOnly' in detail.item, false);
});

test('content-type allowlists retain the fields used by each archive section', async () => {
  const records = {
    topics_and_positions: [{ _id: 'p', topic_number: 1, group: 'ideas', title: 'Topic', definition: 'Definition', private_note: 'hidden' }],
    books_by_ghannouchi: [{ _id: 'ba', book_number: 1, title: 'Authored', category: 'Books', full_text: 'Book text', private_note: 'hidden' }],
    books_about_ghannouchi: [{ _id: 'bb', book_number: 2, title: 'Study', original_title: 'Original', author: 'Author', full_text: 'Study text', private_note: 'hidden' }],
    quotes: [{ _id: 'q', quote_number: 3, title: 'Quote', quote_text: 'Quote text', source_book: 'Book', private_note: 'hidden' }],
    timeline: [{ _id: 't', event_number: 4, phase: 'Phase', date_year: '2000', details: 'Event details', private_note: 'hidden' }],
    achievements: [{ _id: 'a', achievement_number: 5, title: 'Achievement', description: 'Impact', private_note: 'hidden' }],
    testimonials: [{ _id: 'ts', testimonial_number: 6, person_name: 'Person', role_title: 'Role', testimonial_quote: 'Testimonial', private_note: 'hidden' }],
    video_archive: [{ _id: 'v', video_number: 7, title: 'Video', description: 'Video description', url: 'https://example.org/video', private_note: 'hidden' }],
    supportive_videos: [{ _id: 'sv', video_number: 8, title: 'Support', description: 'Support description', url: 'https://example.org/support', private_note: 'hidden' }],
  };
  const store = createMongoArchiveStore(memoryDatabase(records), Object.keys(records));
  const cases = [
    ['positions', 'topicPosition', 'definition'],
    ['booksAuthored', 'authoredBook', 'full_text'],
    ['booksAbout', 'bookAbout', 'original_title'],
    ['quotes', 'quote', 'quote_text'],
    ['timeline', 'timelineEvent', 'details'],
    ['achievements', 'achievement', 'description'],
    ['testimonials', 'testimonial', 'testimonial_quote'],
    ['media', 'video', 'description'],
  ];
  for (const [resource, type, field] of cases) {
    const result = await store.list(resource, { page: 1, limit: 20, filters: {} });
    const row = resource === 'media' ? result.items.find((item) => item.type === type) : result.items[0];
    assert.ok(row && field in row, `${type} must retain ${field}`);
    assert.equal('private_note' in row, false, `${type} must omit unapproved source fields`);
  }
  const media = await store.list('media', { page: 1, limit: 20, filters: {} });
  const supportive = media.items.find((item) => item.type === 'supportiveVideo');
  assert.equal(supportive.description, 'Support description');
  assert.equal('private_note' in supportive, false);
});

test('allowlists retain every named top-level field in the redacted Atlas inventory', async () => {
  const makeRecord = (fields) => Object.fromEntries(fields.map((field) => [field, `synthetic-${field}`]));
  const records = {
    topics_and_positions: [{ _id: 'p', ...makeRecord([
      'topic_number', 'group', 'title', 'definition', 'position', 'sharia_grounding',
      'historical_context', 'approved_books', 'key_concepts', 'refutations',
      'consensus_national_aspect', 'impact_and_legacy', 'summary', 'full_text',
    ]) }],
    books_by_ghannouchi: [{ _id: 'ba', ...makeRecord([
      'book_number', 'category', 'title', 'publication_year', 'publisher',
      'pages_volumes', 'download_link', 'overview', 'full_text',
    ]) }],
    books_about_ghannouchi: [{ _id: 'bb', ...makeRecord([
      'book_number', 'category', 'title', 'original_title', 'author',
      'publisher_year', 'language', 'summary', 'full_text',
    ]) }],
    quotes: [{ _id: 'q', ...makeRecord([
      'quote_number', 'group', 'title', 'quote_text', 'source_book',
      'source_details', 'analysis', 'full_text',
    ]) }],
    timeline: [{ _id: 't', ...makeRecord([
      'event_number', 'phase', 'date_year', 'details', 'full_text',
    ]) }],
    achievements: [{ _id: 'a', ...makeRecord([
      'achievement_number', 'title', 'description', 'full_text',
    ]) }],
    testimonials: [{ _id: 'ts', ...makeRecord([
      'testimonial_number', 'person_name', 'role_title', 'testimonial_quote', 'full_text',
    ]) }],
    video_archive: [{ _id: 'v', ...makeRecord([
      'video_number', 'section', 'title', 'date', 'occasion', 'location', 'url', 'summary', 'full_text',
    ]) }],
    supportive_videos: [{ _id: 'sv', ...makeRecord([
      'video_number', 'category', 'title', 'description', 'url', 'full_text',
    ]) }],
  };
  const store = createMongoArchiveStore(memoryDatabase(records), Object.keys(records));
  const cases = [
    ['positions', 'topics_and_positions'], ['booksAuthored', 'books_by_ghannouchi'],
    ['booksAbout', 'books_about_ghannouchi'], ['quotes', 'quotes'],
    ['timeline', 'timeline'], ['achievements', 'achievements'],
    ['testimonials', 'testimonials'], ['media', 'video_archive'],
  ];
  for (const [resource, collection] of cases) {
    const result = await store.list(resource, { page: 1, limit: 100, filters: {} });
    const row = resource === 'media'
      ? result.items.find((item) => item.type === 'video')
      : result.items[0];
    for (const field of Object.keys(records[collection][0]).filter((key) => key !== '_id')) {
      assert.ok(field in row, `${collection}.${field} from redacted inventory must remain available`);
    }
  }
});

test('new database collection names supply all content routes and group filters', async () => {
  const records = {
    topics_and_positions: [{ _id: 'p-1', group: 'thought', title: 'Topic', position: 'Position', topic_number: 1 }],
    books_by_ghannouchi: [{ _id: 'b-1', book_number: 1, title: 'Book by', full_text: 'Full text' }],
    books_about_ghannouchi: [{ _id: 'b-2', book_number: 2, original_title: 'Book about', full_text: 'Full text' }],
    timeline: [{ _id: 'e-1', event_number: 1, date_year: '2000', details: 'Event' }],
    achievements: [{ _id: 'a-1', achievement_number: 1, title: 'Achievement' }],
    video_archive: [{ _id: 'v-1', video_number: 1, title: 'Archive video' }],
    supportive_videos: [{ _id: 'v-2', video_number: 2, title: 'Supportive video', category: 'interview' }],
    testimonials: [{ _id: 't-1', testimonial_number: 1, testimonial_quote: 'Quote' }],
    quotes: [{ _id: 'q-1', quote_number: 1, quote_text: 'Quote text' }],
  };
  const store = createMongoArchiveStore(memoryDatabase(records), Object.keys(records));
  assert.equal((await store.list('positions', { page: 1, limit: 20 })).total, 1);
  assert.equal((await store.list('booksAuthored', { page: 1, limit: 20 })).total, 1);
  assert.equal((await store.list('booksAbout', { page: 1, limit: 20 })).total, 1);
  assert.equal((await store.list('timeline', { page: 1, limit: 20 })).total, 1);
  assert.equal((await store.list('achievements', { page: 1, limit: 20 })).total, 1);
  assert.equal((await store.list('media', { page: 1, limit: 20 })).total, 2);
  assert.equal((await store.list('testimonials', { page: 1, limit: 20 })).total, 1);
  assert.equal((await store.list('quotes', { page: 1, limit: 20 })).total, 1);
  assert.equal((await store.taxonomy()).categories[0].group, 'thought');
});

test('indexed related-position selection preserves the previous matching order', async () => {
  const records = {
    topics_and_positions: [
      { _id: 'p1', topic_number: 1, group: 'G1 (1)', title: 'Current' },
      { _id: 'p2', topic_number: 2, group: 'G2 (1)', title: 'Unrelated' },
      { _id: 'p3', topic_number: 3, group: 'G1 (1)', title: 'Same group' },
      { _id: 'p4', topic_number: 4, group: 'G1', title: 'Same cleaned group' },
      { _id: 'p5', topic_number: 5, group: 'G1 (1)', title: 'Same group later' },
    ],
  };
  const store = createMongoArchiveStore(memoryDatabase(records), ['topics_and_positions']);
  const detail = await store.getPositionById('p1');
  assert.deepEqual(detail.related.map((item) => item.id), ['p3', 'p4', 'p5']);
});

test('complete snapshot responses match the per-topic cross-link baseline', async () => {
  const records = {
    topics_and_positions: [
      { _id: 'p1', topic_number: 1, group: 'political thought (2)', title: 'Democracy', definition: 'Democracy and freedom', related_books: 'Democracy and freedom', full_text: '' },
      { _id: 'p2', topic_number: 2, group: 'political thought (2)', title: 'Public freedoms', definition: 'Public liberties', related_books: 'Public liberties in Tunisia', full_text: '' },
    ],
    books_by_ghannouchi: [
      { _id: 'b1', book_number: 1, title: 'Democracy and freedom', author: 'Rached Ghannouchi', publication_year: '2011' },
    ],
    books_about_ghannouchi: [],
    articles: [
      { _id: 'a1', title: 'Public liberties in Tunisia', summary: 'public liberties and democracy', content: 'A longer article about public liberties and democracy.', datePublished: '2014-01-01', sourceUrl: 'https://example.test/article' },
    ],
    quotes: [{ _id: 'q1', quote_number: 1, group: 'political thought', title: 'Quote', quote_text: 'A quote about freedom and democracy.' }],
    timeline: [{ _id: 't1', event_number: 1, date_year: '2000', details: 'A timeline event.' }],
    achievements: [{ _id: 'ach1', achievement_number: 1, title: 'Achievement', description: 'A documented achievement.' }],
    testimonials: [{ _id: 'ts1', testimonial_number: 1, person_name: 'Contributor', testimonial_quote: 'A testimonial.' }],
    video_archive: [{ _id: 'v1', video_number: 1, title: 'Public freedoms lecture', description: 'A lecture about public freedoms.', url: 'https://example.test/video' }],
    supportive_videos: [],
  };
  const collections = Object.keys(records);
  const optimizedStore = createMongoArchiveStore(memoryDatabase(records), collections);
  const baselineStore = createMongoArchiveStore(memoryDatabase(records), collections, {
    crossLinkResolverFactory: (sources) => (topic) => resolveTopicCrossLinks({ topic, ...sources }),
  });
  const readPublicSnapshot = async (store) => ({
    homepage: await store.homepage(),
    taxonomy: await store.taxonomy(),
    positions: await store.list('positions', { page: 1, limit: 100, filters: {} }),
    authoredBooks: await store.list('booksAuthored', { page: 1, limit: 100, filters: {} }),
    booksAbout: await store.list('booksAbout', { page: 1, limit: 100, filters: {} }),
    articles: await store.list('articles', { page: 1, limit: 100, filters: {} }),
    quotes: await store.list('quotes', { page: 1, limit: 100, filters: {} }),
    timeline: await store.list('timeline', { page: 1, limit: 100, filters: {} }),
    achievements: await store.list('achievements', { page: 1, limit: 100, filters: {} }),
    testimonials: await store.list('testimonials', { page: 1, limit: 100, filters: {} }),
    media: await store.list('media', { page: 1, limit: 100, filters: {} }),
    positionDetails: await Promise.all(['p1', 'p2'].map((id) => store.getPositionById(id))),
    bookDetails: await store.getBookById('b1'),
    articleDetails: await store.getArticleById('a1'),
    search: await store.search({ q: 'democracy', page: 1, limit: 100 }),
  });

  assert.deepEqual(await readPublicSnapshot(optimizedStore), await readPublicSnapshot(baselineStore));
});

test('media category filters match category fields alongside the media record type', async () => {
  const records = {
    video_archive: [
      { _id: 'youtube-a', video_number: 1, title: 'Interview', category: '25', section: '25', videoId: 'UdTHl0goJOI' },
      { _id: 'youtube-b', video_number: 2, title: 'Speech', category: '22', section: '22', videoId: '3YHlYcl9BO8' },
    ],
  };
  const store = createMongoArchiveStore(memoryDatabase(records), ['video_archive']);
  const result = await store.list('media', { page: 1, limit: 10, filters: { collection: 'video_archive', type: '25' } });

  assert.equal(result.total, 1);
  assert.equal(result.items[0].videoId, 'UdTHl0goJOI');
});

test('expired snapshots serve cached data while a single refresh runs in the background', async () => {
  const records = { video_archive: [{ _id: 'v-1', video_number: 1, title: 'Original' }] };
  let slowReads = false;
  let activeBuildReads = 0;
  const database = {
    collection(name) {
      return {
        find() {
          return {
            limit() { return this; },
            async toArray() {
              activeBuildReads += 1;
              if (slowReads) await new Promise((resolve) => setTimeout(resolve, 40));
              return records[name] || [];
            },
          };
        },
      };
    },
  };
  const store = createMongoArchiveStore(database, ['video_archive'], { cacheTtlMs: 10 });
  const initial = await store.list('media', { page: 1, limit: 20, filters: {} });
  assert.equal(initial.items[0].title, 'Original');

  records.video_archive = [{ _id: 'v-1', video_number: 1, title: 'Refreshed' }];
  slowReads = true;
  await new Promise((resolve) => setTimeout(resolve, 15));
  const refreshStartedAfter = activeBuildReads;
  const duringRefreshResults = await Promise.all(Array.from({ length: 8 }, () =>
    store.list('media', { page: 1, limit: 20, filters: {} })));
  assert.ok(duringRefreshResults.every((result) => result.items[0].title === 'Original'));
  assert.equal(activeBuildReads, refreshStartedAfter + 1, 'concurrent requests share one refresh');

  await new Promise((resolve) => setTimeout(resolve, 60));
  const refreshed = await store.list('media', { page: 1, limit: 20, filters: {} });
  assert.equal(refreshed.items[0].title, 'Refreshed');
});

test('failed refresh retains the last snapshot and backs off repeated refresh attempts', async () => {
  const records = { video_archive: [{ _id: 'v-1', video_number: 1, title: 'Last good' }] };
  let failReads = false;
  let readCount = 0;
  const database = {
    collection(name) {
      return {
        find() {
          return {
            limit() { return this; },
            async toArray() {
              readCount += 1;
              if (failReads) throw new Error('temporary Mongo failure');
              return records[name] || [];
            },
          };
        },
      };
    },
  };
  const store = createMongoArchiveStore(database, ['video_archive'], {
    cacheTtlMs: 10,
    staleWhileRevalidateMs: 1_000,
    refreshRetryMs: 1_000,
  });
  await store.list('media', { page: 1, limit: 20, filters: {} });
  failReads = true;
  await new Promise((resolve) => setTimeout(resolve, 15));

  const duringFailure = await Promise.all(Array.from({ length: 4 }, () =>
    store.list('media', { page: 1, limit: 20, filters: {} })));
  assert.ok(duringFailure.every((result) => result.items[0].title === 'Last good'));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(readCount, 2, 'one failed refresh runs for the concurrent group');

  const duringBackoff = await store.list('media', { page: 1, limit: 20, filters: {} });
  assert.equal(duringBackoff.items[0].title, 'Last good');
  assert.equal(readCount, 2, 'the retry backoff prevents another Mongo read');
});

test('missing data sources remain unavailable', async () => {
  const store = createMongoArchiveStore(memoryDatabase({}), []);
  await assert.rejects(store.list('positions', { page: 1, limit: 20 }), ArchiveDataUnavailableError);
  await assert.rejects(store.list('booksAbout', { page: 1, limit: 20 }), ArchiveDataUnavailableError);
});
