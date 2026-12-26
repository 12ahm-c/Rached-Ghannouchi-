import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');
export const BOOK_COVERS_DIR = path.join(PROJECT_ROOT, 'images');

/**
 * Explicit 1-to-1 mapping between `books_by_ghannouchi.book_number`
 * and the cover image filename inside the root `images/` folder.
 * Newspaper interviews #31 and #32 were intentionally excluded/removed.
 */
export const BOOK_COVER_FILES = Object.freeze({
  1: 'كتاب الحريات العامة في الدولة الإسلامية.jpg',
  2: 'الحركة الإسلامية ومسألة التغيير.jpg',
  3: 'book-cover-03-muqabalat.jpeg',
  4: 'من تجربة الحركة الإسلامية في تونس.jpg',
  5: 'القدر عند ابن تيمية.gif',
  6: 'الديمقراطية وحقوق الإنسان في الإسلام.jpg',
  7: 'حقوق المواطنة حقوق غير المسلم.jpg',
  8: 'الوسطية السياسية عند الإمام يوسف القرضاوي.jpg',
  9: 'إرهاصات الثورة.png',
  10: 'طريقنا إلى الحضارة.png',
  11: 'ما هو الغرب.png',
  12: 'القضية الفلسطينية على مفترق طريقين.jpg',
  13: 'مكانة الأسرة في البناء الإسلامي والبناء الغربي.jpeg',
  14: 'نحو أفق جديد ... نصوص حول الإسلام الديمقراطي.png',
  15: 'رمضان والفاعلية الحضارية.png',
  16: 'حول الديمقراطية في الاسلام.png',
  17: 'تأصيل لمفاهيم معاصرة (4) العلمانية.png',
  18: 'نحو تأصيل لمفاهيم معاصرة (3) ... الحرية.png',
  19: 'تأصيل لمفاهيم معاصرة (5) جدلية الوحدة.png',
  20: 'تأصيل لمفاهيم إسلامية (2) المواطنة.png',
  21: 'المنبر خطب جمعة بعد الثورة.png',
  22: 'حوار المرحلة مع الشيخ راشد الغنوشي.png',
  23: 'الحركة الإسلامية والتحديث.jpeg',
  24: 'بداية الطريق الإسلاميون والقضية الفلسطينية.png',
  25: 'حق الاختلاف وواجب وحدة الصف.png',
  26: 'في المبادئ الأساسية للديمقراطية وأصول الحكم.png',
  27: 'من الفكر الإسلامي في تونس.png',
  28: 'حركة الاتجاه الإسلامي في تونس نقد ذاتي.png',
  29: 'محاور إسلامية.png',
  30: 'حوار الشيخ راشد مع J.A.P شتاء 1990.png',
  33: 'المرأة المسلمة في تونس بين التوجيهات والواقع.png',
  34: 'المرأة بين القرآن الكريم وواقع المسلمين.jpg',
  35: 'مسيرة الصحوة الإسلامية.png',
});

export function getBookCoverPath(bookNumber) {
  const num = Number.parseInt(String(bookNumber || ''), 10);
  if (!Number.isInteger(num) || num < 1) return null;
  const filename = BOOK_COVER_FILES[num];
  if (!filename) return null;
  const resolved = path.resolve(BOOK_COVERS_DIR, filename);
  if (!resolved.startsWith(BOOK_COVERS_DIR + path.sep)) return null;
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

export function getBookCoverWebpPath(bookNumber) {
  const originalPath = getBookCoverPath(bookNumber);
  if (!originalPath) return null;
  const optimizedDir = path.join(BOOK_COVERS_DIR, 'optimized');
  const resolved = path.resolve(optimizedDir, `${path.basename(originalPath)}.webp`);
  if (!resolved.startsWith(optimizedDir + path.sep)) return null;
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}

export function getBookCoverVersion(bookNumber) {
  const originalPath = getBookCoverPath(bookNumber);
  if (!originalPath) return null;
  const webpPath = getBookCoverWebpPath(bookNumber);
  const originalMtime = fs.statSync(originalPath).mtimeMs;
  const webpMtime = webpPath ? fs.statSync(webpPath).mtimeMs : 0;
  return Math.trunc(Math.max(originalMtime, webpMtime));
}

export function getBookCoverUrl(bookNumber) {
  const version = getBookCoverVersion(bookNumber);
  if (version === null) return '';
  return `/api/v1/books/covers/${Number.parseInt(String(bookNumber), 10)}?v=${version}`;
}
