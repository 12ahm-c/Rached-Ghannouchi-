import dotenv from 'dotenv';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

dotenv.config({ path: resolve('backend/.env') });
const apiKey = process.env.YOUTUBE_API_KEY;
if (!apiKey) throw new Error('YOUTUBE_API_KEY is missing from backend/.env.');
const records = JSON.parse(await readFile(resolve('approved_youtube_videos.json'), 'utf8'));
const ids = [...new Set(records.map((record) => record.videoId))];
const statuses = new Map();
const base = 'https://www.googleapis.com/youtube/v3/videos';

for (let index = 0; index < ids.length; index += 50) {
  const batch = ids.slice(index, index + 50);
  const url = new URL(base);
  url.searchParams.set('part', 'status,contentDetails,snippet');
  url.searchParams.set('id', batch.join(','));
  url.searchParams.set('key', apiKey);
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    const error = data?.error;
    throw new Error(`videos.list failed with HTTP ${response.status}: ${error?.errors?.[0]?.reason || error?.message || 'request failed'}`);
  }
  const returned = new Set();
  for (const video of data.items || []) {
    returned.add(video.id);
    statuses.set(video.id, {
      videoId: video.id,
      privacyStatus: video.status?.privacyStatus || 'unknown',
      embeddable: video.status?.embeddable === true,
      durationPresent: Boolean(video.contentDetails?.duration),
      thumbnailPresent: Boolean(video.snippet?.thumbnails),
    });
  }
  for (const id of batch) if (!returned.has(id)) statuses.set(id, { videoId: id, privacyStatus: 'unavailable', embeddable: false, durationPresent: false, thumbnailPresent: false });
}

const rows = ids.map((id) => statuses.get(id));
const result = {
  checkedAt: new Date().toISOString(),
  requestCount: Math.ceil(ids.length / 50),
  requested: ids.length,
  returned: rows.filter((item) => item.privacyStatus !== 'unavailable').length,
  publicAndEmbeddable: rows.filter((item) => item.privacyStatus === 'public' && item.embeddable).length,
  unavailable: rows.filter((item) => item.privacyStatus === 'unavailable').length,
  nonPublic: rows.filter((item) => item.privacyStatus !== 'public' && item.privacyStatus !== 'unavailable').length,
  nonEmbeddable: rows.filter((item) => item.privacyStatus === 'public' && !item.embeddable).length,
  missingPlaybackMetadata: rows.filter((item) => !item.durationPresent || !item.thumbnailPresent).length,
  items: rows,
};
await mkdir(resolve('backups'), { recursive: true });
await writeFile(resolve('backups/approved-youtube-live-status.json'), `${JSON.stringify(result, null, 2)}\n`, { encoding: 'utf8', flag: 'w' });
console.log(JSON.stringify({ ...result, items: undefined }));
