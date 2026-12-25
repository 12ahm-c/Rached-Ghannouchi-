import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyScopedVideoRollback,
  applyScopedVideoUpserts,
  createScopedRollbackPlan,
  createSourceUpsertPlan,
  parseVideoImportArguments,
} from '../scripts/lib/scoped-video-import.js';
import { assertMongoTargetConfirmed } from '../src/database/target-confirmation.js';

const sourceRow = (videoId, title) => ({
  _id: `youtube_${videoId}`,
  source_file: 'approved_youtube_videos.json',
  platform: 'youtube',
  videoId,
  title,
});

function memoryDatabase(initialRows = []) {
  const rows = new Map(initialRows.map((row) => [row._id, structuredClone(row)]));
  const writes = [];
  const collection = {
    find(filter = {}) {
      const ids = filter?._id?.$in;
      return {
        async toArray() {
          return [...rows.values()]
            .filter((row) => !ids || ids.includes(row._id))
            .map((row) => structuredClone(row));
        },
      };
    },
    async bulkWrite(operations) {
      writes.push(structuredClone(operations));
      for (const operation of operations) {
        if (operation.replaceOne) {
          const { filter, replacement, upsert } = operation.replaceOne;
          if (rows.has(filter._id) || upsert) rows.set(filter._id, structuredClone(replacement));
        } else if (operation.updateOne) {
          const { filter, update, upsert } = operation.updateOne;
          if (rows.has(filter._id) || upsert) {
            rows.set(filter._id, { ...(rows.get(filter._id) || { _id: filter._id }), ...structuredClone(update.$set) });
          }
        } else if (operation.deleteOne) {
          rows.delete(operation.deleteOne.filter._id);
        } else {
          throw new Error('Unexpected write operation in test fixture.');
        }
      }
      return { acknowledged: true };
    },
  };
  const database = { collection: () => collection };
  const client = {
    startSession() {
      return {
        startTransaction() {},
        async commitTransaction() {},
        async abortTransaction() {},
        async endSession() {},
      };
    },
  };
  return {
    database,
    client,
    rows,
    writes,
    add(row) { rows.set(row._id, structuredClone(row)); },
  };
}

test('source import inserts new IDs, updates verified owned IDs, and keeps unrelated records', async () => {
  const existing = [
    { ...sourceRow('Abcdefghijk', 'Old title'), extraLegacyField: 'preserve-on-rollback' },
    { _id: 'manual-record-1', title: 'Manual record', platform: 'archive' },
  ];
  const fixture = memoryDatabase(existing);
  let savedChangeSet;
  const result = await applyScopedVideoUpserts({
    database: fixture.database,
    client: fixture.client,
    sourceRows: [sourceRow('Abcdefghijk', 'Updated title'), sourceRow('ZXcvbnm1234', 'New title')],
    operationId: 'synthetic-import-operation',
    backupWriter: async (changeSet) => {
      assert.equal(fixture.writes.length, 0, 'backup must finish before import writes');
      savedChangeSet = structuredClone(changeSet);
      return 'synthetic-backup-path';
    },
  });

  assert.equal(result.wouldInsert, 1);
  assert.equal(result.wouldUpdate, 1);
  assert.equal(result.wouldDelete, 0);
  assert.equal(fixture.rows.get('youtube_Abcdefghijk').title, 'Updated title');
  assert.equal(fixture.rows.get('youtube_Abcdefghijk').extraLegacyField, 'preserve-on-rollback');
  assert.equal(fixture.rows.get('youtube_ZXcvbnm1234').title, 'New title');
  assert.deepEqual(fixture.rows.get('manual-record-1'), existing[1]);
  assert.equal(savedChangeSet.beforeRows.length, 1);
  assert.equal(savedChangeSet.afterRows.length, 2);
  assert.equal(fixture.writes.flat().some((operation) => 'deleteOne' in operation || 'deleteMany' in operation), false);
});

test('a matching ID without verified source ownership is preserved and blocks apply', async () => {
  const unowned = { _id: 'youtube_Abcdefghijk', platform: 'youtube', videoId: 'Abcdefghijk', title: 'Unowned' };
  const plan = createSourceUpsertPlan([sourceRow('Abcdefghijk', 'Incoming')], [unowned]);
  assert.deepEqual(plan.conflicts, ['youtube_Abcdefghijk']);
  assert.equal(plan.upserts.length, 0);

  const fixture = memoryDatabase([unowned]);
  await assert.rejects(applyScopedVideoUpserts({
    database: fixture.database,
    client: fixture.client,
    sourceRows: [sourceRow('Abcdefghijk', 'Incoming')],
    operationId: 'synthetic-conflict-operation',
    backupWriter: async () => assert.fail('Backup must not be created for an ownership conflict.'),
  }), /without verified source ownership/);
  assert.deepEqual(fixture.rows.get(unowned._id), unowned);
  assert.equal(fixture.writes.length, 0);
});

test('backup failure aborts the transaction before any import write', async () => {
  const fixture = memoryDatabase([]);
  await assert.rejects(applyScopedVideoUpserts({
    database: fixture.database,
    client: fixture.client,
    sourceRows: [sourceRow('Abcdefghijk', 'New title')],
    operationId: 'synthetic-backup-failure',
    backupWriter: async () => { throw new Error('synthetic backup failure'); },
  }), /synthetic backup failure/);
  assert.equal(fixture.writes.length, 0);
  assert.equal(fixture.rows.size, 0);
});

test('rollback removes only records created by the operation and keeps later unrelated rows', async () => {
  const oldOwned = { ...sourceRow('Abcdefghijk', 'Before import'), description: 'prior value' };
  const fixture = memoryDatabase([oldOwned]);
  let changeSet;
  await applyScopedVideoUpserts({
    database: fixture.database,
    client: fixture.client,
    sourceRows: [sourceRow('Abcdefghijk', 'Updated by import'), sourceRow('ZXcvbnm1234', 'Inserted by import')],
    operationId: 'synthetic-original-operation',
    backupWriter: async (backup) => { changeSet = structuredClone(backup); return 'synthetic-import-backup'; },
  });
  const unrelated = { _id: 'manual-added-after-import', title: 'Added later' };
  fixture.add(unrelated);
  let safetyBackup;
  const rollback = await applyScopedVideoRollback({
    database: fixture.database,
    client: fixture.client,
    changeSet,
    operationId: 'synthetic-rollback-operation',
    backupWriter: async (backup) => {
      assert.equal(fixture.writes.length, 1, 'rollback safety backup must precede restoration writes');
      safetyBackup = structuredClone(backup);
      return 'synthetic-rollback-backup';
    },
  });

  assert.deepEqual(rollback.deleteIds, ['youtube_ZXcvbnm1234']);
  assert.deepEqual(fixture.rows.get('youtube_Abcdefghijk'), oldOwned);
  assert.equal(fixture.rows.has('youtube_ZXcvbnm1234'), false);
  assert.deepEqual(fixture.rows.get(unrelated._id), unrelated);
  assert.equal(safetyBackup.beforeRows.some((row) => row._id === unrelated._id), false);
  const rollbackDeletes = fixture.writes.at(-1).filter((operation) => 'deleteOne' in operation);
  assert.deepEqual(rollbackDeletes.map((operation) => operation.deleteOne.filter._id), ['youtube_ZXcvbnm1234']);
});

test('rollback refuses to overwrite a target that changed after the recorded import', () => {
  const changeSet = {
    kind: 'scoped-video-change-set',
    collection: 'video_archive',
    operationId: 'synthetic-operation',
    targetIds: ['youtube_Abcdefghijk'],
    beforeRows: [],
    afterRows: [sourceRow('Abcdefghijk', 'Imported')],
  };
  assert.throws(() => createScopedRollbackPlan(changeSet, [sourceRow('Abcdefghijk', 'Edited later')]), /changed after/);
});

test('full collection backups are rejected by the scoped rollback path', () => {
  assert.throws(() => createScopedRollbackPlan({
    kind: 'full-snapshot-archive-only',
    database: 'ghannouchi',
    collections: { video_archive: [], supportive_videos: [] },
  }, []), /Full collection backups cannot be rolled back/);
});

test('rollback backup failure prevents restoration writes', async () => {
  const imported = sourceRow('Abcdefghijk', 'Imported');
  const fixture = memoryDatabase([imported]);
  const changeSet = {
    kind: 'scoped-video-change-set',
    collection: 'video_archive',
    operationId: 'synthetic-operation',
    targetIds: [imported._id],
    beforeRows: [],
    afterRows: [imported],
  };
  await assert.rejects(applyScopedVideoRollback({
    database: fixture.database,
    client: fixture.client,
    changeSet,
    operationId: 'synthetic-rollback',
    backupWriter: async () => { throw new Error('synthetic rollback backup failure'); },
  }), /synthetic rollback backup failure/);
  assert.deepEqual(fixture.rows.get(imported._id), imported);
  assert.equal(fixture.writes.length, 0);
});

test('preview is the default and write or rollback modes require explicit host confirmation', () => {
  assert.deepEqual(parseVideoImportArguments([]), {
    apply: false, backupOnly: false, rollbackPath: null, confirmedHost: '',
  });
  const apply = parseVideoImportArguments(['--apply']);
  assert.equal(apply.apply, true);
  assert.throws(() => assertMongoTargetConfirmed('mongodb+srv://operator:unused@cluster.example/?retryWrites=true', apply.confirmedHost), /requires --confirm-host/);
  assert.throws(() => parseVideoImportArguments(['--rollback', 'change-set.ejson']), /--apply/);
  const rollback = parseVideoImportArguments(['--rollback', 'change-set.ejson', '--apply', '--confirm-host=cluster.example']);
  assert.equal(rollback.rollbackPath, 'change-set.ejson');
  assert.equal(rollback.confirmedHost, 'cluster.example');
});
