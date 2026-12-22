// Pasted sites (mongoose-drift 1.4.0 -> 1.5.0):
//   apps.source    'github' for every app that existed before; 'paste' = files pasted in the dashboard, no repository
//   siteversions   new collection with the saved files: unique { appId, sha }, and { appId, savedAt } to find the newest
// Idempotent: only apps missing the field are touched, and createIndex is a no-op the second time.
import { backfill, backupCollection } from '../scripts/migrate-helpers.js';

const INDEXES = [
  { keys: { appId: 1, sha: 1 }, options: { name: 'appId_1_sha_1', unique: true } },
  { keys: { appId: 1, savedAt: -1 }, options: { name: 'appId_1_savedAt_-1' } },
];

export async function up(db) {
  const backup = await backupCollection(db, 'apps', 'apps-source');
  if (backup) console.log(`  backup written to ${backup}`);
  await backfill(db, 'apps', { source: { $exists: false } }, { $set: { source: 'github' } });
  for (const { keys, options } of INDEXES) await db.collection('siteversions').createIndex(keys, options);
}

// Reverts only the backfilled default. Pasted apps and their files stay: they are user data that exists nowhere else.
export async function down(db) {
  await db.collection('apps').updateMany({ source: 'github' }, { $unset: { source: '' } });
  for (const { options } of INDEXES) {
    try {
      await db.collection('siteversions').dropIndex(options.name);
    } catch (err) {
      // IndexNotFound (27) / NamespaceNotFound (26): already gone, which is the state down wants.
      if (err.code !== 27 && err.code !== 26) throw err;
    }
  }
}
