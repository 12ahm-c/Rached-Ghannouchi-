import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');
export const IMAGES_DIR = path.join(PROJECT_ROOT, 'ressources', 'ghannouchi_all_images');
const CSV_PATH = path.join(PROJECT_ROOT, 'ressources', 'rached_ghannouchi_final_archive.csv');

const SAFE_FILENAME_PATTERN = /^[0-9A-Za-z._-]+\.(?:jpg|jpeg|png|webp)$/i;
const ALLOWED_PAGE_URL_HOSTS = new Set(['commons.wikimedia.org']);

export function sanitizeGalleryPageUrl(value) {
  const candidate = String(value || '').trim();
  if (!candidate) return '';
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || !ALLOWED_PAGE_URL_HOSTS.has(url.hostname.toLowerCase())) return '';
    if (url.username || url.password || url.port) return '';
    return url.href;
  } catch {
    return '';
  }
}

const FEATURED_HERO_FILENAME = '014.jpg';
const FEATURED_MEDIA_FILENAME = '019.jpg';
const FEATURED_PARLIAMENT_FILENAME = '023.jpg';
const FEATURED_CHATHAM_FILENAME = '001.jpg';
const FEATURED_YOUTH_FILENAME = '017.jpg';

function parseCsvLine(line) {
  const columns = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      columns.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  columns.push(current);
  return columns;
}

let cachedItems = null;

export function loadGalleryItems() {
  if (cachedItems) return cachedItems;
  if (!fs.existsSync(CSV_PATH) || !fs.existsSync(IMAGES_DIR)) {
    cachedItems = [];
    return cachedItems;
  }
  const availableFiles = new Set(fs.readdirSync(IMAGES_DIR));
  const raw = fs.readFileSync(CSV_PATH, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((line) => line.trim());
  const items = [];

  for (const line of lines.slice(1)) {
    const cols = parseCsvLine(line);
    const filename = (cols[1] || '').trim();
    if (!filename || !SAFE_FILENAME_PATTERN.test(filename) || !availableFiles.has(filename)) continue;
    const width = Number.parseInt(cols[7] || '0', 10) || 0;
    const height = Number.parseInt(cols[8] || '0', 10) || 0;
    const num = Number.parseInt(cols[0] || '0', 10) || items.length + 1;
    const description = (cols[5] || '').trim();
    const date = (cols[6] || '').trim();
    items.push({
      id: `photo_${String(num).padStart(3, '0')}`,
      type: 'photo',
      number: num,
      filename,
      url: getGalleryImageUrl(filename),
      remoteUrl: (cols[3] || '').trim(),
      pageUrl: sanitizeGalleryPageUrl(cols[4]),
      title: description || `صورة أرشيفية #${num}`,
      description,
      date: date === 'غير محدد' ? '' : date,
      width,
      height,
      platform: (cols[9] || '').trim(),
      isPortrait: height >= width * 0.95,
      verified: true,
    });
  }

  cachedItems = items;
  return cachedItems;
}

export function getGalleryImagePath(filename) {
  const candidate = String(filename || '').trim();
  if (!SAFE_FILENAME_PATTERN.test(candidate)) return null;
  const resolved = path.resolve(IMAGES_DIR, candidate);
  if (!resolved.startsWith(IMAGES_DIR + path.sep)) return null;
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

export function getGalleryImageWebpPath(filename) {
  const originalPath = getGalleryImagePath(filename);
  if (!originalPath) return null;
  const optimizedDir = path.join(IMAGES_DIR, 'optimized');
  const resolved = path.resolve(optimizedDir, `${path.basename(originalPath)}.webp`);
  if (!resolved.startsWith(optimizedDir + path.sep)) return null;
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

export function getGalleryImageVersion(filename) {
  const originalPath = getGalleryImagePath(filename);
  if (!originalPath) return null;
  const webpPath = getGalleryImageWebpPath(filename);
  const originalMtime = fs.statSync(originalPath).mtimeMs;
  const webpMtime = webpPath ? fs.statSync(webpPath).mtimeMs : 0;
  return Math.trunc(Math.max(originalMtime, webpMtime));
}

export function getGalleryImageUrl(filename) {
  const version = getGalleryImageVersion(filename);
  if (version === null) return '';
  return `/api/v1/gallery/images/${encodeURIComponent(String(filename).trim())}?v=${version}`;
}

export function getFeaturedPhotos() {
  const items = loadGalleryItems();
  const byFile = new Map(items.map((item) => [item.filename, item]));
  return {
    heroPortrait: byFile.get(FEATURED_HERO_FILENAME) || items.find((i) => i.isPortrait) || items[0] || null,
    mediaSpotlight: byFile.get(FEATURED_MEDIA_FILENAME) || items[1] || null,
    parliament: byFile.get(FEATURED_PARLIAMENT_FILENAME) || null,
    chatham: byFile.get(FEATURED_CHATHAM_FILENAME) || null,
    youth: byFile.get(FEATURED_YOUTH_FILENAME) || null,
    preview: [
      byFile.get(FEATURED_CHATHAM_FILENAME),
      byFile.get(FEATURED_PARLIAMENT_FILENAME),
      byFile.get('003.jpg'),
      byFile.get('008.jpg'),
      byFile.get('022.jpg'),
      byFile.get(FEATURED_YOUTH_FILENAME),
    ].filter(Boolean),
  };
}
