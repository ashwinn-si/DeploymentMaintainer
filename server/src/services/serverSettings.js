import ServerSetting from '../models/ServerSetting.js';

const KEY = 'server';
export const DEPLOY_QUEUE_MODES = ['sequential', 'parallel'];

// Missing document (migration not run yet) behaves like the default.
export async function getServerSettings() {
  const doc = await ServerSetting.findOne({ key: KEY }).lean();
  const mode = doc?.deployQueueMode;
  return { deployQueueMode: DEPLOY_QUEUE_MODES.includes(mode) ? mode : 'sequential' };
}

export async function updateServerSettings(patch) {
  await ServerSetting.updateOne({ key: KEY }, { $set: patch, $setOnInsert: { key: KEY } }, { upsert: true });
  return getServerSettings();
}
