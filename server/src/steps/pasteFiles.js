import fsp from 'node:fs/promises';
import path from 'node:path';
import { decodeSiteFile } from '../lib/pastedSite.js';
import { getLatestSiteVersion, getSiteVersion } from '../services/siteVersions.js';
import { removeInsideAppsDir } from '../services/git.js';

export const type = 'pasteFiles';

const MAX_LOGGED_FILES = 20;

export function label() {
  return 'Write site files';
}

// The gitSync of pasted sites: fills the app's folder from the database instead of from a repository.
export async function run(ctx) {
  const { app, config, log, state, stepId, sha } = ctx;
  const version = sha ? await getSiteVersion(app._id, sha) : await getLatestSiteVersion(app._id);
  if (!version) {
    throw new Error(sha ? `version ${sha.slice(0, 7)} is no longer stored (only the most recent ones are kept)` : 'this site has no files yet');
  }

  const dir = state.repoDir ?? path.join(config.APPS_DIR, app.name);
  // Start empty: a file the previous version had under another name must not stay published.
  await removeInsideAppsDir(config, path.basename(dir));
  for (const [i, file] of version.files.entries()) {
    const target = path.join(dir, file.path);
    const data = decodeSiteFile(file);
    await fsp.mkdir(path.dirname(target), { recursive: true });
    await fsp.writeFile(target, data);
    if (i < MAX_LOGGED_FILES) log.info(`wrote ${file.path} (${data.length} bytes)`, stepId);
  }
  if (version.files.length > MAX_LOGGED_FILES) log.info(`…and ${version.files.length - MAX_LOGGED_FILES} more files`, stepId);

  state.repoDir = dir;
  state.appDir = dir;
  state.sha = version.sha;
  return { sha: version.sha };
}
