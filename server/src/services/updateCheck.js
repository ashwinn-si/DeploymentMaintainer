import { getCommitsBehind } from './github.js';

const TTL_MS = 60 * 1000;
// appId -> { key, behindBy, checkedAt, inFlight }
const cache = new Map();

// How many commits the app's branch is ahead of what is deployed, from a cache that refreshes in the background.
// Never awaits GitHub, so listing apps stays fast; returns null until the first check finishes (or when unknown).
export function getCachedBehindBy(config, app) {
  if (!app.currentCommitSha || !app.repoFullName) return null;
  const id = String(app._id);
  const key = `${app.repoFullName}#${app.branch}@${app.currentCommitSha}`;
  let entry = cache.get(id);
  if (!entry || entry.key !== key) {
    entry = { key, behindBy: null, checkedAt: 0, inFlight: false };
    cache.set(id, entry);
  }
  if (!entry.inFlight && Date.now() - entry.checkedAt > TTL_MS) {
    entry.inFlight = true;
    const [owner, repo] = app.repoFullName.split('/');
    getCommitsBehind(config, owner, repo, app.currentCommitSha, app.branch)
      .then((r) => { entry.behindBy = r.behindBy; })
      .catch(() => { /* keep the last known value; retried after the TTL */ })
      .finally(() => {
        entry.checkedAt = Date.now();
        entry.inFlight = false;
      });
  }
  return entry.behindBy;
}

export function __resetUpdateCheck() {
  cache.clear();
}
