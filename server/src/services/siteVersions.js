import App from '../models/App.js';
import Deployment from '../models/Deployment.js';
import SiteVersion from '../models/SiteVersion.js';
import { siteSha } from '../lib/pastedSite.js';

// Uploads can hold images, so unlike log lines the history is not kept for all 50 deployments.
export const KEEP_SITE_VERSIONS = 10;

export async function getLatestSiteVersion(appId) {
  return SiteVersion.findOne({ appId }).sort({ savedAt: -1 }).lean();
}

export async function getSiteVersion(appId, sha) {
  return SiteVersion.findOne({ appId, sha }).lean();
}

// Stores `files` (already through normalizeSiteFiles) as the version the next deploy uses.
export async function saveSiteVersion(appId, files) {
  const sha = siteSha(files);
  const version = await SiteVersion.findOneAndUpdate(
    { appId, sha },
    { $set: { savedAt: new Date() }, $setOnInsert: { files } },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  await pruneSiteVersions(appId, sha);
  return version;
}

// Keeps the newest version, the live one, and the most recent others that were deployed (rollback targets).
async function pruneSiteVersions(appId, newestSha) {
  const app = await App.findById(appId).select('currentCommitSha').lean();
  const deployed = new Set(await Deployment.distinct('commitSha', { appId }));
  const versions = await SiteVersion.find({ appId }).sort({ savedAt: -1 }).select('sha').lean();
  const targets = versions.map((v) => v.sha).filter((sha) => deployed.has(sha)).slice(0, KEEP_SITE_VERSIONS);
  await SiteVersion.deleteMany({ appId, sha: { $nin: [newestSha, app?.currentCommitSha, ...targets].filter(Boolean) } });
}

export async function deleteSiteVersions(appId) {
  await SiteVersion.deleteMany({ appId });
}
