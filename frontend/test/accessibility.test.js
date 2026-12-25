import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const styles = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');
const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');

function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = hex.slice(1).match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255);
    const [r, g, b] = channels.map((channel) => channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('stitch midnight, mist, ice, gold, and light surface tokens meet WCAG AA/AAA contrast', () => {
  assert.match(styles, /--abyss:\s*#06131A/i);
  assert.match(styles, /--midnight:\s*#091B24/i);
  assert.match(styles, /--midnight-glow:\s*#163B4B/i);
  assert.match(styles, /--midnight-card:\s*#0F2733/i);
  assert.match(styles, /--midnight-border:\s*#1E4152/i);
  assert.match(styles, /--mist:\s*#C8DCE4/i);
  assert.match(styles, /--mist-light:\s*#EBF3F6/i);
  assert.match(styles, /--ice:\s*#88B7CA/i);
  assert.match(styles, /--surface:\s*#F7FAFB/i);
  assert.match(styles, /--ink:\s*#0B1921/i);
  assert.match(styles, /--ink-muted:\s*#495D68/i);
  assert.match(styles, /--rule:\s*#D6E2E8/i);
  assert.match(styles, /--void:\s*#F7FAFB/i);
  assert.match(styles, /--charcoal:\s*#FFFFFF/i);
  assert.match(styles, /--void:\s*#06131A/i);
  assert.match(styles, /--gold:\s*#D1AE6C/i);
  assert.match(styles, /--font-display:\s*'Cairo'/i);

  assert.ok(contrastRatio('#0B1921', '#F7FAFB') >= 16, 'ink on light surface >= 16:1');
  assert.ok(contrastRatio('#495D68', '#F7FAFB') >= 6, 'muted ink on light surface >= 6:1');
  assert.ok(contrastRatio('#7C5E28', '#F7FAFB') >= 5, 'gold-dark on light surface >= 5:1');
  assert.ok(contrastRatio('#FFFFFF', '#091B24') >= 16, 'white on midnight >= 16:1');
  assert.ok(contrastRatio('#EBF3F6', '#06131A') >= 15, 'mist-light on abyss >= 15:1');
  assert.ok(contrastRatio('#C8DCE4', '#091B24') >= 11, 'mist on midnight >= 11:1');
  assert.ok(contrastRatio('#88B7CA', '#091B24') >= 7.5, 'ice on midnight >= 7.5:1');
  assert.ok(contrastRatio('#D1AE6C', '#0F2733') >= 6.5, 'gold on midnight-card >= 6.5:1');
  assert.ok(contrastRatio('#06131A', '#D1AE6C') >= 8, 'abyss on gold >= 8:1');
});

test('the interface has a skip link, named main landmark, language-aware direction, and image alt text', () => {
  assert.match(app, /className="skip-link" href="#main-content"/);
  assert.match(app, /<main className="app-main" id="main-content"/);
  assert.match(app, /document\.documentElement\.dir = lang === 'ar' \? 'rtl' : 'ltr'/);
  assert.match(app, /<img className="record-image" src=\{resolveAssetUrl\(view\.image\)\} alt=\{view\.imageAlt\}/);
  assert.match(app, /adaptArchiveRecord\(record, lang, pageKey\)/);
  assert.match(app, /className="archive-quotation"/);
  assert.doesNotMatch(app, /Object\.entries\(record/);
});

test('record details and lightbox use labelled native dialogs, close controls, and reader actions', () => {
  assert.match(app, /aria-labelledby=\{videoOnly \? undefined : 'archive-detail-title'\}/);
  assert.match(app, /<h2 id="archive-detail-title">/);
  assert.match(app, /aria-labelledby="lightbox-title"/);
  assert.match(app, /dialog\.showModal\(\)/);
  assert.match(app, /className="dialog-close"/);
  assert.match(app, /allowFullScreen/);
  assert.match(app, /onClick=\{copyQuote\}/);
  assert.match(app, /onClick=\{shareQuote\}/);
  assert.match(app, /onClick=\{saveQuoteCard\}/);
  assert.match(styles, /\.archive-dialog::backdrop\s*\{/);
  assert.match(styles, /\.detail-field\s*\{/);
  assert.match(styles, /@media \(max-width: 620px\)/);
});
