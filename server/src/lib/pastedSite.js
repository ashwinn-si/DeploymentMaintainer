import crypto from 'node:crypto';
import { z } from 'zod';
import { HttpError } from './httpError.js';

// Decoded size. As base64 this stays under both the 20 MB request limit and MongoDB's 16 MB document limit.
export const MAX_SITE_BYTES = 8 * 1024 * 1024;
export const MAX_SITE_FILES = 300;

// `branch` is required on apps and deployments; pasted sites have none, so they all carry this label.
export const PASTE_BRANCH = 'pasted';

export const siteFilesSchema = z.array(z.object({
  path: z.string(),
  content: z.string(),
  encoding: z.enum(['utf8', 'base64']).default('utf8'),
}));

// Spaces and non-English names are fine; anything that could leave the folder, hide a file or confuse a shell is not.
function validateSitePath(filePath) {
  const segments = filePath.split('/');
  const bad = filePath.length > 200
    || /[\\:*?"<>|\x00-\x1f\x7f]/.test(filePath)
    || segments.some((s) => s === '' || s.startsWith('.') || s === 'node_modules' || s !== s.trim());
  if (bad) throw new HttpError(400, `Invalid file name: "${filePath.slice(0, 200)}"`);
}

export function decodeSiteFile({ content, encoding }) {
  return Buffer.from(content, encoding === 'base64' ? 'base64' : 'utf8');
}

// Checks files already parsed by siteFilesSchema and returns them sorted by path (so equal sites hash equally).
export function normalizeSiteFiles(input) {
  if (input.length > MAX_SITE_FILES) throw new HttpError(400, `Too many files (${input.length}, max ${MAX_SITE_FILES})`);
  const paths = new Set();
  let bytes = 0;
  for (const file of input) {
    validateSitePath(file.path);
    if (paths.has(file.path)) throw new HttpError(400, `"${file.path}" is there twice`);
    paths.add(file.path);
    bytes += decodeSiteFile(file).length;
  }
  for (const p of paths) {
    for (let i = p.indexOf('/'); i !== -1; i = p.indexOf('/', i + 1)) {
      if (paths.has(p.slice(0, i))) throw new HttpError(400, `"${p.slice(0, i)}" is both a file and a folder`);
    }
  }
  const index = input.find((f) => f.path === 'index.html');
  if (!index || !index.content.trim()) throw new HttpError(400, 'The site needs an index.html with some content');
  if (bytes > MAX_SITE_BYTES) {
    throw new HttpError(413, `The site is too large (${(bytes / 1024 / 1024).toFixed(1)} MB, max ${MAX_SITE_BYTES / 1024 / 1024} MB)`);
  }
  return input
    .map(({ path, content, encoding }) => ({ path, content, encoding }))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
}

// 40 hex characters like a commit sha, so it fits everywhere one is stored, validated or shortened.
export function siteSha(files) {
  const content = JSON.stringify(files.map((f) => [f.path, f.encoding, f.content]));
  return crypto.createHash('sha1').update(content).digest('hex');
}
