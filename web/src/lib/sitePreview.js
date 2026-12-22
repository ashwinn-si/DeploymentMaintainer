import { findRefs, insertAt, isHtml, maskInert, resolveRef } from './siteFiles.js';

// Builds one self-contained HTML document out of a site that is not served anywhere yet: every local file becomes a
// data: URL. It runs in public/site-preview.html, an isolated frame, so nothing in it can reach the dashboard.

const MIME = {
  html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript',
  json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2',
  ttf: 'font/ttf', otf: 'font/otf', mp3: 'audio/mpeg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm',
  txt: 'text/plain', md: 'text/plain', csv: 'text/csv', xml: 'application/xml',
};
const mimeOf = (path) => MIME[path.split('.').pop().toLowerCase()] ?? 'application/octet-stream';

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function dataUrl(file, content = file.content) {
  const mime = mimeOf(file.path);
  return file.encoding === 'base64' ? `data:${mime};base64,${file.content}` : `data:${mime};charset=utf-8;base64,${toBase64(content)}`;
}

// Runs inside the preview before the page's own code. Serialized with toString(), so it must not use anything from
// this module, and it is put on one line, so it must not contain line comments. It reports problems to the dashboard and stands in for what an isolated frame does not have.
function previewRuntime(config) {
  const send = (type, data) => parent.postMessage({ source: 'site-preview', type, ...data }, '*');
  const text = (value) => {
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (typeof value === 'string') return value;
    try { return JSON.stringify(value) ?? String(value); } catch { return String(value); }
  };
  const local = (ref) => {
    try {
      const url = new URL(ref, `http://site.invalid/${config.page}`);
      return url.host === 'site.invalid' ? decodeURIComponent(url.pathname.slice(1)) : null;
    } catch { return null; }
  };

  addEventListener('error', (e) => {
    if (e.message) send('problem', { message: e.message, file: e.filename, line: e.lineno });
  }, true);
  addEventListener('unhandledrejection', (e) => send('problem', { message: text(e.reason) }));
  const logError = console.error;
  console.error = (...args) => {
    send('problem', { message: args.map(text).join(' ') });
    logError.apply(console, args);
  };

  /* Storage and cookies throw in an isolated frame, which would look like a bug the live site does not have. */
  for (const name of ['localStorage', 'sessionStorage']) {
    const items = new Map();
    const store = {
      getItem: (k) => items.get(String(k)) ?? null,
      setItem: (k, v) => { items.set(String(k), String(v)); },
      removeItem: (k) => { items.delete(String(k)); },
      clear: () => items.clear(),
      key: (i) => [...items.keys()][i] ?? null,
      get length() { return items.size; },
    };
    Object.defineProperty(window, name, { value: store, configurable: true });
  }
  const cookies = new Map();
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: () => [...cookies].map(([k, v]) => `${k}=${v}`).join('; '),
    set: (value) => {
      const [pair] = String(value).split(';');
      const at = pair.indexOf('=');
      cookies.set(pair.slice(0, at).trim(), pair.slice(at + 1).trim());
    },
  });

  const realFetch = window.fetch;
  window.fetch = (input, init) => {
    const path = typeof input === 'string' || input instanceof URL ? local(String(input)) : null;
    if (path === null) return realFetch.call(window, input, init);
    if (config.data[path]) return realFetch.call(window, config.data[path], init);
    return Promise.resolve(new Response('Not found', { status: 404 }));
  };

  addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href]');
    const href = link?.getAttribute('href');
    if (!href || href.startsWith('#') || e.defaultPrevented) return;
    const path = local(href);
    if (path === null) {
      if (/^https?:$/.test(link.protocol)) { link.target = '_blank'; link.rel = 'noopener'; }
      return;
    }
    e.preventDefault();
    const page = [path, `${path.replace(/\/$/, '')}/index.html`.replace(/^\//, '')].find((p) => config.pages.includes(p));
    if (page) send('navigate', { page });
    else send('problem', { message: `The link to "${href}" leads to a page that is not in the site` });
  });
}

// Inside a <script>, "</script>" or "<!--" in a string would end or confuse it.
const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const MODULE_SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(["'])(\.{0,2}\/[^"']+)\2/g;

// Returns { html, urls } where urls maps each data: URL back to its file, to name it in error messages.
export function buildPreview(files, page) {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const urls = new Map();
  const cache = new Map();

  // Local imports go through an import map, so a module shared by two others is still loaded only once.
  const moduleCode = (code, from) => code.replace(MODULE_SPECIFIER, (all, lead, quote, ref) => {
    const path = resolveRef(ref, from);
    return byPath.has(path) ? `${lead}${quote}site:/${encodeURI(path)}${quote}` : all;
  });
  const cssCode = (css, from, seen = []) => css.replace(
    /url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)|(@import\s+)(?:"([^"]*)"|'([^']*)')/gi,
    (all, a, b, c, atImport, d, e) => {
      const file = byPath.get(resolveRef(a ?? b ?? c ?? d ?? e, from));
      // The URL goes in unquoted, so it is safe inside style="..." too.
      return file && !seen.includes(file.path) ? `${atImport ?? ''}url(${urlOf(file, [...seen, from])})` : all;
    },
  );
  const urlOf = (file, seen = []) => {
    if (cache.has(file.path)) return cache.get(file.path);
    let { content } = file;
    if (file.encoding === 'utf8' && /\.css$/i.test(file.path)) content = cssCode(content, file.path, [...seen, file.path]);
    if (file.encoding === 'utf8' && /\.m?js$/i.test(file.path)) content = moduleCode(content, file.path);
    const url = dataUrl(file, content);
    // Inside an @import cycle the result is cut short, so only a top-level stylesheet is worth keeping.
    if (seen.length === 0 || !/\.css$/i.test(file.path)) cache.set(file.path, url);
    urls.set(url, file.path);
    return url;
  };

  let html = byPath.get(page)?.content ?? '';
  for (const ref of findRefs(html, page).reverse()) {
    const file = byPath.get(ref.path);
    if (file) html = html.slice(0, ref.start) + urlOf(file) + html.slice(ref.end);
  }
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(?=<\/style\s*>)/gi, (all, tag, css) => tag + cssCode(css, page));
  html = html.replace(/(<script\b[^>]*\btype\s*=\s*["']?module\b[^>]*>)([\s\S]*?)(?=<\/script\s*>)/gi, (all, tag, code) => tag + moduleCode(code, page));
  html = html.replace(/<[a-z][^<>]*\sstyle\s*=[^<>]*>/gi, (tag) => (/url\(/i.test(tag) ? cssCode(tag.replace(/&quot;/g, "'"), page) : tag));

  const imports = {};
  const usesImports = (f) => f.encoding === 'utf8' && /\.(m?js|html?)$/i.test(f.path) && f.content.search(MODULE_SPECIFIER) !== -1;
  if (files.some(usesImports)) {
    for (const file of files) if (/\.(m?js|json)$/i.test(file.path)) imports[`site:/${encodeURI(file.path)}`] = urlOf(file);
  }
  // A page may have only one import map in older browsers, so an existing one is extended.
  let ownMap = false;
  html = html.replace(/(<script\b[^>]*\btype\s*=\s*["']?importmap\b[^>]*>)([\s\S]*?)(?=<\/script\s*>)/i, (all, tag, json) => {
    try {
      const map = JSON.parse(json);
      for (const [name, target] of Object.entries(map.imports ?? {})) {
        const file = byPath.get(resolveRef(target, page));
        if (file) map.imports[name] = urlOf(file);
      }
      ownMap = true;
      return tag + scriptJson({ ...map, imports: { ...map.imports, ...imports } });
    } catch {
      return all;
    }
  });

  const data = {};
  for (const file of files) if (/\.(json|txt|csv|xml|md|svg|html?|css)$/i.test(file.path)) data[file.path] = urlOf(file);
  const config = { page, pages: files.map((f) => f.path).filter(isHtml), data };
  // On one line, so the page's own line numbers stay right in error messages.
  const runtime = `<script>(${previewRuntime.toString().replace(/\s*\n\s*/g, ' ')})(${scriptJson(config)})</script>`
    + (ownMap || Object.keys(imports).length === 0 ? '' : `<script type="importmap">${scriptJson({ imports })}</script>`);
  const start = /<head\b[^>]*>/i.exec(maskInert(html)) ?? /<html\b[^>]*>/i.exec(maskInert(html)) ?? /^\s*<!doctype[^>]*>/i.exec(html);
  return { html: insertAt(html, start ? start.index + start[0].length : 0, runtime), urls };
}
