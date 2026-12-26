import test from 'node:test';
import assert from 'node:assert/strict';
import { createTopicCrossLinkResolver, resolveTopicCrossLinks } from '../src/services/cross-link-service.js';

test('shared cross-link indexes return the same links for every topic as per-topic resolution', () => {
  const booksBy = [
    { id: 'book-1', title: 'Freedom and Democracy', displayTitle: 'Freedom and Democracy', publicationYear: '2011', coverImage: '/cover-1.webp' },
    { id: 'book-2', title: 'Islam and Public Liberties', displayTitle: 'Islam and Public Liberties', publicationYear: '2004' },
  ];
  const articles = [
    { id: 'article-1', displayTitle: 'Freedom and democratic transition', cleanSummary: 'freedom democracy transition', cleanContent: 'A long article about public freedoms and democracy.', isoDate: '2014-01-01', year: '2014', categoryId: 'politics' },
    { id: 'article-2', displayTitle: 'Public liberties in Tunisia', cleanSummary: 'liberties Tunisia', cleanContent: 'Public liberties and constitutional reform.', isoDate: '2018-01-01', year: '2018', categoryId: 'politics' },
  ];
  const videos = [
    { id: 'video-1', displayTitle: 'Democracy and public freedoms', description: 'A talk about democracy.', summary: 'Public freedoms', occasion: 'Conference', url: 'https://example.test/watch/1', year: '2014', cleanCategory: 'lecture' },
    { id: 'video-2', displayTitle: 'Islam and modernity', description: 'A lecture on Islam and modernity.', summary: '', occasion: '', url: 'https://example.test/watch/2', year: '2010', cleanCategory: 'lecture' },
  ];
  const topics = [
    {
      id: 'topic-1', displayTitle: 'Freedom and democracy', cleanGroup: 'political thought',
      relatedBooks: ['Freedom and Democracy'], articlesAndWritings: ['Freedom and democratic transition'],
      lecturesAndInterviews: ['Democracy and public freedoms'],
    },
    {
      id: 'topic-2', displayTitle: 'Public liberties', cleanGroup: 'political thought',
      relatedBooks: ['Islam and Public Liberties'], articlesAndWritings: ['Public liberties in Tunisia'],
      lecturesAndInterviews: ['Islam and modernity'],
    },
  ];
  const resolveShared = createTopicCrossLinkResolver({ booksBy, articles, videos });

  for (const topic of topics) {
    assert.deepEqual(
      resolveShared(topic),
      resolveTopicCrossLinks({ topic, booksBy, articles, videos }),
    );
  }
});
