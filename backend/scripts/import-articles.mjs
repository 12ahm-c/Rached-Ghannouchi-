import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDatabaseConfig } from '../src/database/config.js';
import { connectDatabase } from '../src/database/connect.js';
import { assertMongoTargetConfirmed, mongoTargetHosts } from '../src/database/target-confirmation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const ARTICLES_JSON_PATH = path.join(PROJECT_ROOT, 'articles.json');
dotenv.config({ path: path.join(PROJECT_ROOT, 'backend', '.env') });
dotenv.config({ path: path.join(PROJECT_ROOT, 'backend', '.env.operator') });

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const confirmationArg = args.find((arg) => arg.startsWith('--confirm-host='));
const confirmedHost = confirmationArg?.slice('--confirm-host='.length) || '';
const unknownArgs = args.filter((arg) => arg !== '--apply' && !arg.startsWith('--confirm-host='));
if (unknownArgs.length || (confirmedHost && !apply)) {
  throw new Error('Use no arguments for a read-only preview, or --apply --confirm-host=<MongoDB-host> to write.');
}

if (!fs.existsSync(ARTICLES_JSON_PATH)) throw new Error('articles.json was not found.');
const raw = JSON.parse(fs.readFileSync(ARTICLES_JSON_PATH, 'utf8'));
if (!Array.isArray(raw) || raw.length === 0) throw new Error('articles.json must contain a non-empty array.');

function isNonEmptyText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

const validArticles = raw.filter((article) => article && typeof article === 'object' && !Array.isArray(article)
  && typeof article._id === 'string' && article._id.trim().length > 0
  && isNonEmptyText(article.title?.ar) && isNonEmptyText(article.content?.ar));
if (validArticles.length !== raw.length) {
  throw new Error(`Article source validation failed: ${raw.length - validArticles.length} invalid record(s). No database connection was opened.`);
}
const duplicateIds = validArticles.length - new Set(validArticles.map((article) => article._id)).size;
if (duplicateIds) throw new Error(`Article source contains ${duplicateIds} duplicate identifier(s). No database connection was opened.`);

const config = getDatabaseConfig(process.env, { access: apply ? 'write' : 'read' });
const configuredHosts = mongoTargetHosts(config.uri);
if (apply) assertMongoTargetConfirmed(config.uri, confirmedHost);
const connection = await connectDatabase(config);
try {
  const collection = connection.database.collection('articles');
  const ids = validArticles.map((article) => article._id);
  const existingRows = await collection.find({ _id: { $in: ids } }, { projection: { _id: 1 } }).toArray();
  const existingIds = new Set(existingRows.map((article) => String(article._id)));
  const wouldInsert = ids.filter((id) => !existingIds.has(id)).length;
  const wouldReplace = ids.length - wouldInsert;
  const summary = {
    mode: apply ? 'apply' : 'preview',
    database: config.databaseName,
    targetHost: configuredHosts.join(','),
    sourceRecords: validArticles.length,
    wouldInsert,
    wouldReplace,
    staleDatabaseRecordsDeleted: 0,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (!apply) {
    console.log('Read-only preview complete. No database records were changed.');
  } else {
    console.warn(`APPLY CONFIRMED for ${config.databaseName}@${configuredHosts.join(',')}: matching article IDs will be replaced and missing IDs inserted; unrelated records will remain.`);
    const operations = validArticles.map((article) => ({
      replaceOne: {
        filter: { _id: article._id },
        replacement: { ...article, _id: article._id },
        upsert: true,
      },
    }));
    const session = connection.client.startSession();
    try {
      let result;
      await session.withTransaction(async () => {
        result = await collection.bulkWrite(operations, { ordered: true, session });
      }, { writeConcern: { w: 'majority' }, readPreference: 'primary' });
      console.log(JSON.stringify({
        applied: true,
        inserted: result.upsertedCount,
        modified: result.modifiedCount,
        matchedUnmodified: result.matchedCount - result.modifiedCount,
      }, null, 2));
    } finally {
      await session.endSession();
    }
  }
} finally {
  await connection.client.close();
}
