const categories = {
  official_meeting: { ar: '\u0644\u0642\u0627\u0621\u0627\u062a \u0631\u0633\u0645\u064a\u0629', en: 'Official meetings' },
  supportive_conference: { ar: '\u0645\u0624\u062a\u0645\u0631\u0627\u062a \u062f\u0627\u0639\u0645\u0629', en: 'Supportive conferences' },
  conference: { ar: '\u0645\u0624\u062a\u0645\u0631\u0627\u062a \u0648\u0645\u0646\u062a\u062f\u064a\u0627\u062a', en: 'Conferences and forums' },
  seminar: { ar: '\u0646\u062f\u0648\u0627\u062a', en: 'Seminars' },
  debate: { ar: '\u0645\u0646\u0627\u0638\u0631\u0627\u062a \u0648\u0646\u0642\u0627\u0634\u0627\u062a', en: 'Debates and discussions' },
  interview: { ar: '\u062d\u0648\u0627\u0631\u0627\u062a \u0648\u0645\u0642\u0627\u0628\u0644\u0627\u062a', en: 'Interviews and dialogues' },
  lecture: { ar: '\u0645\u062d\u0627\u0636\u0631\u0627\u062a', en: 'Lectures' },
  speech: { ar: '\u062e\u0637\u0627\u0628\u0627\u062a \u0648\u062a\u0635\u0631\u064a\u062d\u0627\u062a', en: 'Speeches and statements' },
  documentary: { ar: '\u062a\u0642\u0627\u0631\u064a\u0631 \u0648\u0648\u062b\u0627\u0626\u0642\u064a\u0627\u062a', en: 'Reports and documentaries' },
  news_report: { ar: '\u0623\u062e\u0628\u0627\u0631 \u0648\u062a\u0642\u0627\u0631\u064a\u0631 \u0639\u0646\u0647', en: 'News reports about him' },
  appearance: { ar: '\u0638\u0647\u0648\u0631 \u0625\u0639\u0644\u0627\u0645\u064a', en: 'Media appearances' },
};

function normalizedText(value) {
  return String(value || '').normalize('NFKD')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064a')
    .toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

const tokenPattern = (terms) => new RegExp(`(?:^| )(?:${terms.join('|')})(?: |$)`, 'u');
const phrasePattern = (terms) => new RegExp(`(?:${terms.join('|')})`, 'u');
const ar = (value) => value;
const terms = {
  officialMeeting: ['\u0644\u0642\u0627\u0621 \u0631\u0633\u0645\u064a', '\u0627\u062c\u062a\u0645\u0627\u0639 \u0631\u0633\u0645\u064a', '\u0627\u0633\u062a\u0642\u0628\u0627\u0644 \u0631\u0633\u0645\u064a', '\u0632\u064a\u0627\u0631\u0629 \u0631\u0633\u0645\u064a\u0629', 'meeting with', 'official meeting', 'official visit', 'reception with', 'rencontre officielle', 'reunion avec', 'visite officielle'],
  conference: ['\u0645\u0624\u062a\u0645\u0631', '\u0627\u0644\u0645\u0624\u062a\u0645\u0631', '\u0645\u0624\u062a\u0645\u0631\u0627\u062a', '\u0645\u0646\u062a\u062f\u0649', '\u0627\u0644\u0645\u0646\u062a\u062f\u0649', '\u0645\u0644\u062a\u0642\u0649', '\u0627\u0644\u0645\u0644\u062a\u0642\u0649', 'conference', 'congress', 'summit', 'forum', 'conf\u00e9rence'],
  seminar: ['\u0646\u062f\u0648\u0629', '\u0627\u0644\u0646\u062f\u0648\u0629', '\u0646\u062f\u0648\u0627\u062a', 'seminar', 'symposium', 'colloquy', 'colloque', 'table ronde'],
  debate: ['\u0645\u0646\u0627\u0638\u0631\u0629', '\u0645\u0646\u0627\u0638\u0631\u0627\u062a', '\u0646\u0642\u0627\u0634', '\u0646\u0642\u0627\u0634\u0627\u062a', '\u062c\u062f\u0644', '\u0627\u0644\u0627\u062a\u062c\u0627\u0647 \u0627\u0644\u0645\u0639\u0627\u0643\u0633', 'debate', 'discussion', 'debat'],
  interview: ['\u062d\u0648\u0627\u0631', '\u0627\u0644\u062d\u0648\u0627\u0631', '\u062d\u0648\u0627\u0631\u0627\u062a', '\u0645\u0642\u0627\u0628\u0644\u0629', '\u0627\u0644\u0645\u0642\u0627\u0628\u0644\u0629', '\u0645\u0642\u0627\u0628\u0644\u0627\u062a', '\u0644\u0642\u0627\u0621', '\u0627\u0644\u0644\u0642\u0627\u0621', '\u062d\u062f\u064a\u062b', '\u0628\u0631\u0646\u0627\u0645\u062c', '\u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062c', '\u062d\u0644\u0642\u0629', '\u0627\u0644\u062d\u0644\u0642\u0629', 'interview', 'dialogue', 'conversation', 'entretien'],
  lecture: ['\u0645\u062d\u0627\u0636\u0631\u0629', '\u0627\u0644\u0645\u062d\u0627\u0636\u0631\u0629', '\u0645\u062d\u0627\u0636\u0631\u0627\u062a', '\u062f\u0631\u0633', '\u0627\u0644\u062f\u0631\u0633', 'lecture', 'lectures', 'lesson', 'cours magistral'],
  speech: ['\u062e\u0637\u0627\u0628', '\u0627\u0644\u062e\u0637\u0627\u0628', '\u062e\u0637\u0627\u0628\u0627\u062a', '\u0643\u0644\u0645\u0629', '\u0627\u0644\u0643\u0644\u0645\u0629', '\u0643\u0644\u0645\u0627\u062a', '\u062a\u0635\u0631\u064a\u062d', '\u0627\u0644\u062a\u0635\u0631\u064a\u062d', '\u062a\u0635\u0631\u064a\u062d\u0627\u062a', '\u0628\u064a\u0627\u0646', '\u0631\u0633\u0627\u0644\u0629', '\u0645\u062f\u0627\u062e\u0644\u0629', '\u0627\u0644\u0645\u062f\u0627\u062e\u0644\u0629', 'address', 'speech', 'statement', 'remarks', 'message', 'discours', 'declaration'],
  documentary: ['\u0648\u062b\u0627\u0626\u0642\u064a', '\u0648\u062b\u0627\u0626\u0642\u064a\u0629', 'documentary', 'documentaire', 'reportage'],
  newsReport: ['\u062e\u0628\u0631', '\u0627\u062e\u0628\u0627\u0631', '\u062a\u0642\u0631\u064a\u0631', '\u062a\u0642\u0627\u0631\u064a\u0631', '\u0627\u0639\u062a\u0642\u0627\u0644', '\u0633\u062c\u0646', '\u064a\u0639\u0644\u0646', '\u064a\u0643\u0634\u0641', '\u064a\u062f\u0639\u0648', '\u064a\u0635\u0631\u062d', '\u064a\u0642\u0648\u0644', 'news', 'report', 'rapport', 'actualite', 'arrest', 'imprisonment'],
  support: ['\u062f\u0627\u0639\u0645', '\u062f\u0627\u0639\u0645\u0629', '\u0645\u0633\u0627\u0646\u062f', '\u0645\u0633\u0627\u0646\u062f\u0629', '\u062a\u0636\u0627\u0645\u0646', '\u062a\u0636\u0627\u0645\u0646\u064a', '\u062a\u0636\u0627\u0645\u0646\u064a\u0629', '\u0645\u0646\u0627\u0635\u0631\u0629', '\u0646\u0635\u0631\u0629', '\u062f\u0641\u0627\u0639', '\u0627\u0637\u0644\u0627\u0642 \u0633\u0631\u0627\u062d', '\u0627\u0644\u062d\u0631\u064a\u0629', '\u0641\u0643\u0648\u0627 \u0627\u0644\u0639\u0627\u0646\u064a', 'support', 'solidarity', 'release', 'free', 'soutien', 'solidarite', 'liberation'],
};

const tokens = Object.fromEntries(Object.entries(terms).map(([key, values]) => [key, tokenPattern(values.map(normalizedText))]));
const phrases = Object.fromEntries(Object.entries(terms).map(([key, values]) => [key, phrasePattern(values.map(normalizedText))]));

export function classifyMedia(record = {}) {
  const text = normalizedText(`${record.title || ''} ${record.displayTitle || ''} ${record.description || ''} ${record.summary || ''}`);
  let key = 'appearance';
  if (tokens.officialMeeting.test(text)) key = 'official_meeting';
  else if ((phrases.conference.test(text) || phrases.seminar.test(text)) && phrases.support.test(text)) key = 'supportive_conference';
  else if (tokens.conference.test(text)) key = 'conference';
  else if (tokens.seminar.test(text)) key = 'seminar';
  else if (tokens.debate.test(text)) key = 'debate';
  else if (tokens.interview.test(text)) key = 'interview';
  else if (tokens.lecture.test(text)) key = 'lecture';
  else if (tokens.speech.test(text)) key = 'speech';
  else if (tokens.documentary.test(text)) key = 'documentary';
  else if (tokens.newsReport.test(text)) key = 'news_report';
  else if (/^(?:interview)$/i.test(String(record.relevanceType || ''))) key = 'interview';
  else if (/^(?:direct appearance)$/i.test(String(record.relevanceType || ''))) key = 'appearance';
  return { mediaCategoryKey: key, mediaCategoryAr: categories[key].ar, mediaCategoryEn: categories[key].en };
}

export const MEDIA_CATEGORIES = Object.entries(categories).map(([key, labels]) => ({ key, ...labels }));
