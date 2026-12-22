// Everything about the files of a pasted or uploaded site that does not need a DOM.
// A file is { path, content, encoding: 'utf8' | 'base64' }; the agent stores and serves the list exactly as sent.

export const MAX_SITE_BYTES = 8 * 1024 * 1024;
export const MAX_SITE_FILES = 300;

const TEXT = /\.(html?|css|m?js|json|svg|txt|md|xml|csv|map|webmanifest)$/i;
const HTML = /\.html?$/i;
const CSS = /\.css$/i;
const JS = /\.m?js$/i;
const IMAGE = /\.(png|jpe?g|gif|svg|webp|avif|ico)$/i;

export const isHtml = (path) => HTML.test(path);
export const isImage = (path) => IMAGE.test(path);
export const textFile = (path, content = '') => ({ path, content, encoding: 'utf8' });

const baseName = (path) => path.split('/').pop();
const isBlank = (file) => file.encoding === 'utf8' && !file.content.trim();

// --- Empty boxes to paste into ------------------------------------------------------

const SLOTS = [['index.html', HTML], ['style.css', CSS], ['script.js', JS]];

// Always offers somewhere to paste a page, a stylesheet and a script, whatever the site already has.
export function withSlots(files) {
  const real = withoutBlankSlots(files);
  const missing = SLOTS.filter(([path, type]) => (path === 'index.html' ? !real.some((f) => f.path === path) : !real.some((f) => type.test(f.path))));
  const all = [...real, ...missing.map(([path]) => files.find((f) => f.path === path) ?? textFile(path))];
  const rank = (f) => (f.path === 'index.html' ? 0 : HTML.test(f.path) ? 1 : CSS.test(f.path) ? 2 : JS.test(f.path) ? 3 : 4);
  return all.sort((a, b) => rank(a) - rank(b) || (a.path < b.path ? -1 : 1));
}

export function withoutBlankSlots(files) {
  return files.filter((f) => !(isBlank(f) && SLOTS.some(([path]) => path === f.path)));
}

// --- Reading references out of HTML -------------------------------------------------

// Blanks comments and inline script/style bodies (same length, so offsets still match the original): a tag that is
// only mentioned inside them must not be taken for a real one.
export function maskInert(html) {
  return html.replace(
    /<!--[\s\S]*?-->|(<(script|style)\b[^>]*>)([\s\S]*?)(?=<\/\2\s*>)/gi,
    (all, openTag) => (openTag ?? '') + ' '.repeat(all.length - (openTag?.length ?? 0)),
  );
}

// The file inside the site that `ref` on `from` points to, or null for another host, a data: URL or an anchor.
export function resolveRef(ref, from) {
  let clean = ref.trim().split(/[?#]/)[0];
  if (!clean || /^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith('//')) return null;
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // a stray % in a file name: use it as written
  }
  const out = clean.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const part of clean.split('/')) {
    if (part === '..') {
      if (out.length === 0) return null;
      out.pop();
    } else if (part && part !== '.') out.push(part);
  }
  return out.join('/') || null;
}

const SRC_TAGS = /^<(?:script|img|source|video|audio|input|embed|track)\b/i;

// Every local file a page loads: [{ path, value, start, end, tag }], start/end delimiting the attribute value.
export function findRefs(html, page) {
  const refs = [];
  for (const tag of maskInert(html).matchAll(/<(?:link|script|img|source|video|audio|input|embed|track)\b[^>]*>/gi)) {
    const attrs = SRC_TAGS.test(tag[0]) ? ['src', 'poster'] : ['href'];
    for (const attr of attrs) {
      const match = new RegExp(`\\s${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag[0]);
      if (!match) continue;
      const value = match[1] ?? match[2] ?? match[3];
      const path = resolveRef(value, page);
      if (!path) continue;
      const end = tag.index + match.index + match[0].length - (match[3] === undefined ? 1 : 0);
      refs.push({ path, value, start: end - value.length, end, tag: tag[0] });
    }
  }
  return refs;
}

const isStylesheet = (ref) => /^<link/i.test(ref.tag) && /\brel\s*=\s*["']?[^"'>]*\bstylesheet\b/i.test(ref.tag);
const isScript = (ref) => /^<script/i.test(ref.tag);

export function insertAt(text, index, piece) {
  return text.slice(0, index) + piece + text.slice(index);
}

// --- Turning what was pasted into a site that works ----------------------------------

// Chat answers are often copied with their Markdown fence (```html ... ```); that is never part of the file.
function stripCodeFence(text) {
  const match = /^\s*```[\w-]*[ \t]*\r?\n([\s\S]*?)\r?\n?```\s*$/.exec(text);
  return match ? match[1] : text;
}

const escapeHtml = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// A bare fragment has no charset or viewport, so it would render garbled text and tiny on phones.
function wrapFragment(html, title) {
  const masked = maskInert(html);
  if (/<!doctype|<(html|head|body)[\s>]/i.test(masked)) return { html, added: 0 };
  const head = [
    '<!doctype html>', '<html lang="en">', '<head>', '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    ...(/<title[\s>]/i.test(masked) ? [] : [`<title>${escapeHtml(title)}</title>`]),
    '</head>', '<body>',
  ];
  return { html: [...head, html, '</body>', '</html>', ''].join('\n'), added: head.length };
}

// The added tags carry no line break, so the line numbers in error messages stay those of the pasted text.
function addStylesheet(html, path) {
  const masked = maskInert(html);
  const before = /<\/head\s*>/i.exec(masked) ?? /<body\b/i.exec(masked);
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html);
  return insertAt(html, before ? before.index : doctype?.[0].length ?? 0, `<link rel="stylesheet" href="${encodeURI(path)}">`);
}

function addScript(html, path, js) {
  const isModule = /^\s*(import\s*["'{*]|import\s+[\w$]+[\s,]|export\s*[{*]|export\s+\w)/m.test(js);
  const tag = `<script${isModule ? ' type="module"' : ''} src="${encodeURI(path)}"></script>`;
  const closing = [...maskInert(html).matchAll(/<\/(?:body|html)\s*>/gi)];
  const before = closing.find((m) => /body/i.test(m[0])) ?? closing[0];
  return before ? insertAt(html, before.index, tag) : html + tag;
}

// A stylesheet or script pasted next to a page that never loads it would do nothing. Only a site's single CSS (or JS)
// file is linked, and only when nothing mentions it: a service worker or a lazily loaded script must stay as it is.
function linkOnlyFile(files, type, slot, wanted, addTag) {
  const own = files.filter((f) => type.test(f.path));
  const index = files.find((f) => f.path === 'index.html');
  if (own.length !== 1 || !index) return;
  const [file] = own;
  const refs = findRefs(index.content, 'index.html').filter(wanted);
  if (refs.some((r) => r.path === file.path)) return;
  if (file.path === slot) {
    // Pasted into the box: take the name the page already uses for it.
    const expected = refs.find((r) => type.test(r.path) && !files.some((f) => f.path.startsWith(`${r.path}/`)));
    if (expected) {
      file.path = expected.path;
      return;
    }
  }
  const name = baseName(file.path);
  const mentioned = files.some((f) => f !== file && f.encoding === 'utf8' && f.content.replace(/<!--[\s\S]*?-->/g, '').includes(name));
  if (!mentioned) index.content = addTag(index.content, file.path, file.content);
}

// Sites live under /<name>/, so "/style.css" would ask the domain root for it.
function relativeRefs(file, paths) {
  const up = '../'.repeat(file.path.split('/').length - 1);
  let html = file.content;
  for (const ref of findRefs(html, file.path).reverse()) {
    if (!ref.value.trim().startsWith('/') || !paths.has(ref.path)) continue;
    html = html.slice(0, ref.start) + up + ref.value.trim().replace(/^\/+/, '') + html.slice(ref.end);
  }
  file.content = html;
}

// What gets saved and previewed for a draft. `missing` lists files a page loads that the site does not have;
// `sources` maps a path to where it is in the draft, { path, lineOffset }: a pasted file may have been renamed, and have
// gained or lost lines at the top.
export function prepareSite(draft, title) {
  const files = withoutBlankSlots(draft).map((f) => ({ ...f }));
  const lineOffsets = files.map(() => 0);
  for (const [i, file] of files.entries()) {
    if (file.encoding !== 'utf8' || !(HTML.test(file.path) || CSS.test(file.path) || JS.test(file.path))) continue;
    const stripped = stripCodeFence(file.content);
    if (stripped !== file.content) lineOffsets[i] -= file.content.slice(0, file.content.indexOf('\n', file.content.indexOf('```')) + 1).split('\n').length - 1;
    file.content = stripped;
  }
  const index = files.find((f) => f.path === 'index.html');
  if (index) {
    const wrapped = wrapFragment(index.content, title || 'Untitled');
    index.content = wrapped.html;
    lineOffsets[files.indexOf(index)] += wrapped.added;
  }
  const draftPaths = files.map((f) => f.path);
  linkOnlyFile(files, CSS, 'style.css', isStylesheet, addStylesheet);
  linkOnlyFile(files, JS, 'script.js', isScript, addScript);

  const sources = new Map(files.map((f, i) => [f.path, { path: draftPaths[i], lineOffset: lineOffsets[i] }]));

  const paths = new Set(files.map((f) => f.path));
  const missing = [];
  for (const file of files) {
    if (!HTML.test(file.path) || file.encoding !== 'utf8') continue;
    relativeRefs(file, paths);
    for (const ref of findRefs(file.content, file.path)) {
      if (!paths.has(ref.path) && !missing.some((m) => m.page === file.path && m.path === ref.path)) {
        missing.push({ page: file.path, path: ref.path });
      }
    }
  }
  return { files, missing, sources };
}

// A request over 2 MB is refused by Nginx sites set up before uploads existed, and from another origin the browser
// reports that as a plain network failure, so say what is likely wrong.
export function saveErrorMessage(err, files, fallback) {
  const bytes = files.reduce((sum, f) => sum + f.content.length, 0);
  const refused = err?.status === 413 || err?.status === 0;
  if (refused && bytes > 1.9 * 1024 * 1024 && !/max \d+ MB/.test(err.message)) {
    return `The upload (${(bytes / 1024 / 1024).toFixed(1)} MB) did not get through. Set client_max_body_size to 20m in the Nginx sites of the control plane and this server, then try again.`;
  }
  return err?.name === 'ApiError' ? err.message : fallback;
}

// --- Uploads ------------------------------------------------------------------------

export class UploadError extends Error {}

const NEEDS_BUILD = 'This is a project that has to be built first. Upload the folder its build creates (usually dist or build), or deploy it from GitHub.';

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

// Everything is stored as UTF-8, so an old page in another charset is converted, its own declaration included.
function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes).replace(/(<meta\b[^>]*\bcharset\s*=\s*["']?)[\w-]+/i, '$1utf-8');
  }
}

async function readFile(path, file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (TEXT.test(path)) return textFile(path, decodeText(bytes));
  return { path, content: bytesToBase64(bytes), encoding: 'base64' };
}

function assertLimits(entries) {
  if (entries.length > MAX_SITE_FILES) throw new UploadError(`Too many files (${entries.length}, max ${MAX_SITE_FILES})`);
  const bytes = entries.reduce((sum, e) => sum + e.file.size, 0);
  if (bytes > MAX_SITE_BYTES) {
    throw new UploadError(`Too large (${(bytes / 1024 / 1024).toFixed(1)} MB, max ${MAX_SITE_BYTES / 1024 / 1024} MB)`);
  }
}

// Hidden files (.env, .git), dependencies and what operating systems leave behind never belong on a site.
const isJunk = (path) => path.split('/').some((s) => s.startsWith('.') || s === 'node_modules' || s === '__MACOSX' || s === 'Thumbs.db' || s === 'desktop.ini');

const inFolder = (entries, folder) => (folder ? entries.filter((e) => e.path.startsWith(`${folder}/`)).map((e) => ({ ...e, path: e.path.slice(folder.length + 1) })) : entries);
const indexOf = (entries) => entries.find((e) => /^index\.html?$/i.test(e.path));

async function isBuildSource(entry) {
  return /<script\b[^>]*\bsrc\s*=\s*["']?[^"'>\s]+\.(jsx|tsx?|vue|svelte)\b|%PUBLIC_URL%/i.test(await entry.file.text());
}

// The folder to publish: the one holding index.html, looking inside the upload when it is not at the top.
async function findSiteRoot(entries) {
  if (indexOf(entries) && !(await isBuildSource(indexOf(entries)))) return entries;
  for (const folder of ['dist', 'build', 'out']) {
    const built = inFolder(entries, folder);
    if (indexOf(built)) return built;
  }
  if (indexOf(entries) || entries.some((e) => e.path === 'package.json')) throw new UploadError(NEEDS_BUILD);

  const pages = entries.filter((e) => HTML.test(e.path) && !e.path.includes('/'));
  if (pages.length === 1) return entries.map((e) => (e === pages[0] ? { ...e, path: 'index.html' } : e));

  const folders = entries.filter((e) => /\/index\.html?$/i.test(e.path)).map((e) => e.path.split('/').slice(0, -1).join('/'));
  const depth = (f) => f.split('/').length;
  const top = folders.filter((f) => depth(f) === Math.min(...folders.map(depth)));
  if (top.length === 1) return inFolder(entries, top[0]);
  throw new UploadError(top.length ? `Several folders have an index.html (${top.slice(0, 3).join(', ')}). Upload just one of them.` : 'No index.html found in that folder.');
}

// `fileList` comes from a folder picker, so every path starts with the chosen folder's own name.
export async function readFolder(fileList) {
  const entries = [...fileList]
    .map((file) => ({ file, path: file.webkitRelativePath.split('/').slice(1).join('/') }))
    .filter((e) => e.path && !isJunk(e.path));
  if (entries.length === 0) throw new UploadError('That folder is empty.');
  const site = await findSiteRoot(entries);
  assertLimits(site);
  return Promise.all(site.map((e) => readFile(/^index\.html?$/i.test(e.path) ? 'index.html' : e.path, e.file)));
}

// Single files are added to what is there: same name replaces, and the only page is the site's page whatever its name.
export async function addFiles(current, fileList) {
  const chosen = [...fileList].filter((f) => !isJunk(f.name)).map((file) => ({ file, path: file.name }));
  if (chosen.length === 0) return current;
  assertLimits(chosen);
  const site = withoutBlankSlots(current);
  const pages = chosen.filter((e) => HTML.test(e.path));
  const hasIndex = site.some((f) => f.path === 'index.html');
  const otherPages = site.some((f) => HTML.test(f.path) && f.path !== 'index.html');
  if (pages.length === 1 && !otherPages) pages[0].path = 'index.html';
  else if (pages.length > 1 && indexOf(pages)) indexOf(pages).path = 'index.html';
  else if (pages.length > 1 && !hasIndex) throw new UploadError('With several pages, name the first one index.html.');

  const next = new Map(site.map((f) => [f.path, f]));
  for (const entry of chosen) {
    const same = site.filter((f) => baseName(f.path) === entry.path);
    const path = same.length === 1 ? same[0].path : entry.path;
    next.set(path, await readFile(path, entry.file));
  }
  return [...next.values()];
}
