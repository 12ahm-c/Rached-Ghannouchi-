import { randomUUID } from 'node:crypto';
import dotenv from 'dotenv';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EJSON } from 'bson';
import { getDatabaseConfig } from '../src/database/config.js';
import { connectDatabase } from '../src/database/connect.js';
import { assertMongoTargetConfirmed, mongoTargetHosts } from '../src/database/target-confirmation.js';
import {
  applyScopedVideoRollback,
  applyScopedVideoUpserts,
  createScopedRollbackPlan,
  createSourceUpsertPlan,
  parseVideoImportArguments,
  validateScopedChangeSet,
} from './lib/scoped-video-import.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const approvedPath = path.join(PROJECT_ROOT, 'approved_youtube_videos.json');
const backupDirectory = path.join(PROJECT_ROOT, 'backups');
dotenv.config({ path: path.join(PROJECT_ROOT, 'backend', '.env') });
dotenv.config({ path: path.join(PROJECT_ROOT, 'backend', '.env.operator') });

const youtubeUrl = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)(?:\/|$)/i;
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;

function validateApproved(records) {
  if (!Array.isArray(records) || records.length === 0) throw new Error('Approved dataset must be a non-empty JSON array.');
  const ids = new Set();
  const problems = [];
  records.forEach((record, index) => {
    const label = `record ${index + 1}`;
    if (!record || typeof record !== 'object' || Array.isArray(record)) { problems.push(`${label} is not an object`); return; }
    if (typeof record.title !== 'string' || !record.title.trim()) problems.push(`${label} has no title`);
    if (record.platform !== 'youtube') problems.push(`${label} is not platform youtube`);
    if (typeof record.videoId !== 'string' || !videoIdPattern.test(record.videoId)) problems.push(`${label} has an invalid videoId`);
    else if (ids.has(record.videoId)) problems.push(`${label} duplicates videoId ${record.videoId}`);
    else ids.add(record.videoId);
    if (record.originalUrl !== `https://www.youtube.com/watch?v=${record.videoId}`) problems.push(`${label} has an unexpected originalUrl`);
    if (record.embedUrl !== `https://www.youtube-nocookie.com/embed/${record.videoId}`) problems.push(`${label} has an unexpected embedUrl`);
    if (typeof record.thumbnailUrl !== 'string' || !/^https:\/\//i.test(record.thumbnailUrl)) problems.push(`${label} has no HTTPS thumbnail`);
    if (record.embeddable !== true) problems.push(`${label} is not approved for embedding`);
    if (record.verificationStatus !== 'approved') problems.push(`${label} is not marked approved`);
    for (const field of ['channelName', 'publishedAt', 'duration', 'category', 'language', 'relevanceType', 'relevanceReason']) {
      if (typeof record[field] !== 'string') problems.push(`${label} has invalid ${field}`);
    }
  });
  if (problems.length) throw new Error(`Approved dataset validation failed (${problems.length} issues): ${problems.slice(0, 12).join('; ')}`);
  return { count: records.length, uniqueVideoIds: ids.size };
}

function mapApprovedRecord(record, index) {
  return {
    _id: `youtube_${record.videoId}`,
    collection: 'video_archive',
    source_file: 'approved_youtube_videos.json',
    video_number: index + 1,
    title: record.title,
    description: record.description || '',
    summary: record.description || '',
    date: record.publishedAt,
    year: String(record.publishedAt || '').slice(0, 4),
    section: record.category,
    occasion: record.relevanceType,
    url: record.originalUrl,
    platform: record.platform,
    videoId: record.videoId,
    originalUrl: record.originalUrl,
    embedUrl: record.embedUrl,
    thumbnailUrl: record.thumbnailUrl,
    channelName: record.channelName,
    publishedAt: record.publishedAt,
    duration: record.duration,
    category: record.category,
    language: record.language,
    relevanceType: record.relevanceType,
    relevanceReason: record.relevanceReason,
    embeddable: record.embeddable,
    verificationStatus: record.verificationStatus,
    originalRecordId: record.originalRecordId ?? null,
    originalRecordIds: Array.isArray(record.originalRecordIds) ? record.originalRecordIds : [],
    discoveredAt: record.discoveredAt || null,
  };
}

async function takeFullSnapshotBackup(database) {
  await mkdir(backupDirectory, { recursive: true });
  const suffix = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDirectory, `youtube-archive-manual-snapshot-${suffix}.ejson`);
  const snapshot = { kind: 'full-snapshot-archive-only', database: 'ghannouchi', createdAt: new Date().toISOString(), collections: {} };
  for (const name of ['video_archive', 'supportive_videos']) {
    snapshot.collections[name] = await database.collection(name).find({}).toArray();
  }
  await writeFile(backupPath, EJSON.stringify(snapshot, null, 2), { encoding: 'utf8', flag: 'wx' });
  return backupPath;
}

async function writeScopedBackup(changeSet, label = 'before-video-change') {
  await mkdir(backupDirectory, { recursive: true });
  const suffix = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDirectory, `youtube-archive-${label}-${suffix}.ejson`);
  await writeFile(backupPath, EJSON.stringify(changeSet, null, 2), { encoding: 'utf8', flag: 'wx' });
  return backupPath;
}

function resolveRollbackPath(inputPath) {
  const resolved = path.resolve(backupDirectory, inputPath);
  if (!resolved.startsWith(`${backupDirectory}${path.sep}`)) {
    throw new Error('Rollback files must be inside the project backups directory.');
  }
  return resolved;
}

const { apply, backupOnly, rollbackPath, confirmedHost } = parseVideoImportArguments(process.argv.slice(2));
let approved = [];
let rollbackChangeSet;
if (rollbackPath) {
  rollbackChangeSet = EJSON.parse(await readFile(resolveRollbackPath(rollbackPath), 'utf8'));
  validateScopedChangeSet(rollbackChangeSet);
} else if (!backupOnly) {
  approved = JSON.parse(await readFile(approvedPath, 'utf8'));
  validateApproved(approved);
}

const config = getDatabaseConfig(process.env, { access: apply ? 'write' : 'read' });
const targetHosts = mongoTargetHosts(config.uri);
if (apply) assertMongoTargetConfirmed(config.uri, confirmedHost);
const connection = await connectDatabase(config);
try {
  const database = connection.database;

  if (backupOnly) {
    const backup = await takeFullSnapshotBackup(database);
    console.log(JSON.stringify({
      mode: 'backup-only', database: config.databaseName, targetHost: targetHosts.join(','),
      backup, rollbackSupported: false, imported: false,
    }, null, 2));
  } else if (rollbackChangeSet) {
    const targetIds = rollbackChangeSet.targetIds;
    const currentRows = await database.collection('video_archive')
      .find({ _id: { $in: targetIds } }).toArray();
    const plan = createScopedRollbackPlan(rollbackChangeSet, currentRows);
    console.log(JSON.stringify({
      mode: apply ? 'rollback-apply' : 'rollback-preview',
      database: config.databaseName,
      targetHost: targetHosts.join(','),
      targetRecords: targetIds.length,
      recordsToRestore: plan.restoreRows.length,
      recordsCreatedByOperationToRemove: plan.deleteIds.length,
      recordsOutsideRecordedScopeChanged: 0,
    }, null, 2));
    if (apply) {
      const result = await applyScopedVideoRollback({
        database,
        client: connection.client,
        changeSet: rollbackChangeSet,
        operationId: randomUUID(),
        backupWriter: (changeSet) => writeScopedBackup(changeSet, 'before-rollback'),
      });
      console.log(JSON.stringify({ applied: true, safetyBackup: result.safetyBackup }, null, 2));
    } else {
      console.log('Read-only rollback preview complete. No database records were changed.');
    }
  } else {
    const sourceRows = approved.map(mapApprovedRecord);
    const targetIds = sourceRows.map((row) => row._id);
    const currentRows = await database.collection('video_archive')
      .find({ _id: { $in: targetIds } }).toArray();
    const plan = createSourceUpsertPlan(sourceRows, currentRows);
    console.log(JSON.stringify({
      mode: apply ? 'apply' : 'preview',
      database: config.databaseName,
      targetHost: targetHosts.join(','),
      approvedSourceRecords: sourceRows.length,
      wouldInsert: plan.wouldInsert,
      wouldUpdateVerifiedSourceRecords: plan.wouldUpdate,
      ownershipConflicts: plan.conflicts.length,
      wouldDelete: 0,
      nonMatchingRecordsRemainUntouched: true,
    }, null, 2));

    if (!apply) {
      console.log('Read-only preview complete. No backup was created and no database records were changed.');
    } else {
      const result = await applyScopedVideoUpserts({
        database,
        client: connection.client,
        sourceRows,
        operationId: randomUUID(),
        backupWriter: (changeSet) => writeScopedBackup(changeSet),
      });
      console.log(JSON.stringify({
        applied: true,
        inserted: result.wouldInsert,
        updated: result.wouldUpdate,
        deleted: 0,
        backup: result.backup,
      }, null, 2));
    }
  }
} finally {
  await connection.client.close();
}
