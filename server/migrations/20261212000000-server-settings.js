// Adds the `serversettings` collection (mongoose-drift 1.3.0 -> 1.4.0) and seeds the single settings document:
//   deployQueueMode  'sequential' (one build at a time, the rest wait in a queue) is the default
// Idempotent: $setOnInsert never overwrites a document that already exists, and createIndex is a no-op the second time.
export async function up(db) {
  const col = db.collection('serversettings');
  await col.createIndex({ key: 1 }, { unique: true });
  await col.updateOne(
    { key: 'server' },
    { $setOnInsert: { key: 'server', deployQueueMode: 'sequential' } },
    { upsert: true },
  );
}

// Deliberately keeps the collection: it only ever holds what an operator chose, and code from before this
// migration never reads it, so leaving it behind loses nothing and a later `up` finds the choice intact.
export async function down() {}
