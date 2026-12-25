import { isDeepStrictEqual } from 'node:util';

const COLLECTION = 'video_archive';
const SOURCE_FILE = 'approved_youtube_videos.json';
const SOURCE_ID_PATTERN = /^youtube_([A-Za-z0-9_-]{11})$/;

export function parseVideoImportArguments(args) {
  const rollbackIndex = args.indexOf('--rollback');
  const rollbackPath = rollbackIndex >= 0 ? args[rollbackIndex + 1] : null;
  const confirmationArg = args.find((arg) => arg.startsWith('--confirm-host='));
  const confirmedHost = confirmationArg?.slice('--confirm-host='.length) || '';
  const apply = args.includes('--apply');
  const backupOnly = args.includes('--backup-only');
  const known = new Set(['--apply', '--backup-only', '--rollback', rollbackPath, confirmationArg].filter(Boolean));
  const unknown = args.filter((arg) => !known.has(arg));
  if (unknown.length || (apply && backupOnly) || (rollbackIndex >= 0 && (!rollbackPath || !apply || backupOnly)) || (confirmedHost && !apply)) {
    throw new Error('Use no arguments for preview, --backup-only, --apply --confirm-host=<MongoDB-host>, or --rollback <scoped-backup.ejson> --apply --confirm-host=<MongoDB-host>.');
  }
  return { apply, backupOnly, rollbackPath, confirmedHost };
}

function rowMap(rows, label) {
  const result = new Map();
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || typeof row._id !== 'string' || !row._id) {
      throw new Error(`${label} contains a record without a string _id.`);
    }
    if (result.has(row._id)) throw new Error(`${label} contains duplicate record identifiers.`);
    result.set(row._id, row);
  }
  return result;
}

function isOwnedSourceRecord(existing, incoming) {
  const match = SOURCE_ID_PATTERN.exec(incoming._id);
  return Boolean(match
    && existing._id === incoming._id
    && existing.source_file === SOURCE_FILE
    && existing.platform === 'youtube'
    && existing.videoId === match[1]
    && incoming.videoId === match[1]);
}

export function createSourceUpsertPlan(sourceRows, existingRows) {
  if (!Array.isArray(sourceRows) || !sourceRows.length) throw new Error('Source rows must be a non-empty array.');
  const source = rowMap(sourceRows, 'Import source');
  const existing = rowMap(existingRows, 'Current target records');
  const upserts = [];
  const afterRows = [];
  const conflicts = [];
  let wouldInsert = 0;
  let wouldUpdate = 0;

  for (const [id, incoming] of source) {
    const current = existing.get(id);
    if (!current) {
      wouldInsert += 1;
      upserts.push(incoming);
      afterRows.push(incoming);
    } else if (isOwnedSourceRecord(current, incoming)) {
      wouldUpdate += 1;
      upserts.push(incoming);
      afterRows.push({ ...current, ...incoming });
    } else {
      conflicts.push(id);
    }
  }

  return { upserts, afterRows, conflicts, wouldInsert, wouldUpdate, wouldDelete: 0 };
}

export function createScopedChangeSet({ operationId, targetIds, beforeRows, afterRows }) {
  const changeSet = {
    kind: 'scoped-video-change-set',
    collection: COLLECTION,
    operationId,
    createdAt: new Date().toISOString(),
    targetIds: [...targetIds],
    beforeRows: [...beforeRows],
    afterRows: [...afterRows],
  };
  validateScopedChangeSet(changeSet);
  return changeSet;
}

export function validateScopedChangeSet(changeSet) {
  if (!changeSet || changeSet.kind !== 'scoped-video-change-set' || changeSet.collection !== COLLECTION
    || typeof changeSet.operationId !== 'string' || !changeSet.operationId
    || !Array.isArray(changeSet.targetIds) || !changeSet.targetIds.length
    || !Array.isArray(changeSet.beforeRows) || !Array.isArray(changeSet.afterRows)) {
    throw new Error('Rollback file is not a supported scoped video change set. Full collection backups cannot be rolled back by this tool.');
  }

  const targets = new Set(changeSet.targetIds);
  if (targets.size !== changeSet.targetIds.length || changeSet.targetIds.some((id) => typeof id !== 'string' || !SOURCE_ID_PATTERN.test(id))) {
    throw new Error('Rollback file contains invalid or duplicate source identifiers.');
  }
  const before = rowMap(changeSet.beforeRows, 'Rollback before-state');
  const after = rowMap(changeSet.afterRows, 'Rollback after-state');
  for (const id of [...before.keys(), ...after.keys()]) {
    if (!targets.has(id)) throw new Error('Rollback file contains a record outside its recorded target scope.');
    const match = SOURCE_ID_PATTERN.exec(id);
    const rows = [before.get(id), after.get(id)].filter(Boolean);
    if (!match || rows.some((row) => row.source_file !== SOURCE_FILE || row.platform !== 'youtube' || row.videoId !== match[1])) {
      throw new Error('Rollback file contains a record without verified approved-source ownership.');
    }
  }
  return { targets, before, after };
}

export function createScopedRollbackPlan(changeSet, currentRows) {
  const { targets, before, after } = validateScopedChangeSet(changeSet);
  const current = rowMap(currentRows, 'Current target records');

  for (const id of targets) {
    const expected = after.get(id);
    const actual = current.get(id);
    if (!isDeepStrictEqual(actual, expected)) {
      throw new Error('Rollback stopped because a target record changed after the recorded operation. No records were changed.');
    }
  }

  return {
    targetIds: [...targets],
    restoreRows: [...before.values()],
    deleteIds: [...targets].filter((id) => !before.has(id)),
  };
}

async function findTargetRows(collection, targetIds, session) {
  return collection.find({ _id: { $in: targetIds } }, { session }).toArray();
}

function writeOperations(rows) {
  return rows.map((row) => ({
    replaceOne: { filter: { _id: row._id }, replacement: row, upsert: true },
  }));
}

function sourceUpsertOperations(rows) {
  return rows.map(({ _id, ...fields }) => ({
    updateOne: { filter: { _id }, update: { $set: fields }, upsert: true },
  }));
}

export async function applyScopedVideoUpserts({ database, client, sourceRows, backupWriter, operationId }) {
  const source = rowMap(sourceRows, 'Import source');
  const targetIds = [...source.keys()];
  const collection = database.collection(COLLECTION);
  const session = client.startSession();
  try {
    session.startTransaction({
      readConcern: { level: 'snapshot' },
      writeConcern: { w: 'majority' },
      readPreference: 'primary',
    });
    const currentRows = await findTargetRows(collection, targetIds, session);
    const plan = createSourceUpsertPlan(sourceRows, currentRows);
    if (plan.conflicts.length) {
      throw new Error(`Import stopped: ${plan.conflicts.length} target identifier(s) exist without verified source ownership. No records were changed.`);
    }
    const currentById = rowMap(currentRows, 'Current target records');
    const changeSet = createScopedChangeSet({
      operationId,
      targetIds,
      beforeRows: targetIds.map((id) => currentById.get(id)).filter(Boolean),
      afterRows: plan.afterRows,
    });

    // The backup must be durable before the first database write.
    const backup = await backupWriter(changeSet);
    await collection.bulkWrite(sourceUpsertOperations(plan.upserts), { ordered: true, session });
    await session.commitTransaction();
    return { ...plan, changeSet, backup };
  } catch (error) {
    try { await session.abortTransaction(); } catch { /* Preserve the original failure. */ }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function applyScopedVideoRollback({ database, client, changeSet, backupWriter, operationId }) {
  const { targets } = validateScopedChangeSet(changeSet);
  const targetIds = [...targets];
  const collection = database.collection(COLLECTION);
  const session = client.startSession();
  try {
    session.startTransaction({
      readConcern: { level: 'snapshot' },
      writeConcern: { w: 'majority' },
      readPreference: 'primary',
    });
    const currentRows = await findTargetRows(collection, targetIds, session);
    const plan = createScopedRollbackPlan(changeSet, currentRows);
    const currentById = rowMap(currentRows, 'Current target records');
    const safetyChangeSet = createScopedChangeSet({
      operationId,
      targetIds,
      beforeRows: [...currentById.values()],
      afterRows: plan.restoreRows,
    });

    // A failed safety backup aborts before restoration writes are issued.
    const safetyBackup = await backupWriter(safetyChangeSet);
    const operations = [
      ...writeOperations(plan.restoreRows),
      ...plan.deleteIds.map((_id) => ({ deleteOne: { filter: { _id } } })),
    ];
    if (operations.length) await collection.bulkWrite(operations, { ordered: true, session });
    await session.commitTransaction();
    return { ...plan, safetyChangeSet, safetyBackup };
  } catch (error) {
    try { await session.abortTransaction(); } catch { /* Preserve the original failure. */ }
    throw error;
  } finally {
    await session.endSession();
  }
}
