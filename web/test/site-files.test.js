import test from 'node:test';
import assert from 'node:assert/strict';
import { File } from 'node:buffer';
import fs from 'node:fs';
import vm from 'node:vm';
import { MAX_SITE_BYTES, addFiles, prepareSite, readFolder, saveErrorMessage, textFile, withSlots } from '../src/lib/siteFiles.js';
import { buildPreview } from '../src/lib/sitePreview.js';

const PAGE = '<!doctype html><html><head><title>x</title></head><body><h1>hi</h1></body></html>';
const site = (files) => Object.entries(files).map(([path, content]) => textFile(path, content));
const prepare = (files, title = 'site') => {
  const out = prepareSite(site(files), title);
  return { ...out, map: Object.fromEntries(out.files.map((f) => [f.path, f.content])) };
};
const folder = (files, top = 'my-site') => Object.entries(files).map(([path, content]) => {
  const file = new File([content], path.split('/').pop());
  Object.defineProperty(file, 'webkitRelativePath', { value: `${top}/${path}` });
  return file;
});
const paths = (files) => files.map((f) => f.path).sort();

// --- pasting ------------------------------------------------------------------------

test('a complete single page is kept byte for byte and empty boxes are dropped', () => {
  assert.deepEqual(prepare({ 'index.html': PAGE, 'style.css': ' \n', 'script.js': '' }).map, { 'index.html': PAGE });
});

test('pasted css and js the page does not load are linked, without moving any line', () => {
  const { map } = prepare({ 'index.html': PAGE, 'style.css': 'h1{}', 'script.js': 'const a = "$&$1";' });
  assert.match(map['index.html'], /<link rel="stylesheet" href="style\.css"><\/head>/);
  assert.match(map['index.html'], /<script src="script\.js"><\/script><\/body>/);
  assert.equal(map['index.html'].split('\n').length, PAGE.split('\n').length);
  const again = prepare(map).map;
  assert.deepEqual(again, map, 'saving twice changes nothing');
});

test('pasted css and js take the names the page already uses; root-absolute references become relative', () => {
  const html = '<html><head><link href="/css/main.css?v=2" rel=stylesheet><link rel="stylesheet" href="https://cdn.example.com/a.css"></head><body><script src=\'./app.js\'></script></body></html>';
  const { map, missing } = prepare({ 'index.html': html, 'style.css': 'a{}', 'script.js': 'x()' });
  assert.deepEqual(Object.keys(map).sort(), ['app.js', 'css/main.css', 'index.html']);
  assert.match(map['index.html'], /<link href="css\/main\.css\?v=2" rel=stylesheet>/);
  assert.match(map['index.html'], /https:\/\/cdn\.example\.com\/a\.css/);
  assert.deepEqual(missing, []);
});

test('root-absolute references in a sub-folder page climb back up', () => {
  const { map } = prepare({ 'index.html': PAGE, 'about/index.html': '<html><img src="/img/a.svg"></html>', 'img/a.svg': '<svg/>' });
  assert.match(map['about/index.html'], /src="\.\.\/img\/a\.svg"/);
});

test('tags in comments and inline scripts are ignored', () => {
  const html = '<html><head></head><body><!-- <script src="script.js"></script> --><script>const s = "</body>";</script></body></html>';
  assert.ok(prepare({ 'index.html': html, 'script.js': 'x()' }).map['index.html'].endsWith('</script><script src="script.js"></script></body></html>'));
});

test('a service worker or lazily loaded script is not linked', () => {
  const html = '<html><body><script>navigator.serviceWorker.register("sw.js")</script></body></html>';
  assert.equal(prepare({ 'index.html': html, 'sw.js': 'x' }).map['index.html'], html);
});

test('fences are stripped, fragments wrapped, and sources map lines back to what was pasted', () => {
  const pasted = '```html\n<p>é</p>\n<b>x</b>\n```';
  const { map, sources } = prepare({ 'index.html': pasted }, 'a<b');
  const { lineOffset } = sources.get('index.html');
  const lines = map['index.html'].split('\n');
  assert.match(map['index.html'], /<meta charset="utf-8">[\s\S]*<title>a&lt;b<\/title>/);
  assert.equal(pasted.split('\n')[2], lines[3 + lineOffset - 1]);

  const renamed = prepare({ 'index.html': '<html><script src="app.js"></script></html>', 'script.js': '\n```js\nboom()\n```' });
  assert.equal(renamed.map['app.js'], 'boom()');
  assert.deepEqual(renamed.sources.get('app.js'), { path: 'script.js', lineOffset: -2 });
});

test('files a page loads that are not there are reported', () => {
  assert.deepEqual(prepare({ 'index.html': '<html><img src="gone.png"><script src="gone.js"></script></html>' }).missing.map((m) => m.path), ['gone.png', 'gone.js']);
});

// --- uploads ------------------------------------------------------------------------

test('a folder is loaded without its own name, hidden files or node_modules; images stay binary', async () => {
  const png = new Uint8Array([137, 80, 78, 71, 0, 255]);
  const files = await readFolder(folder({ 'index.html': PAGE, 'img/a b.png': png, '.env': 'SECRET=1', '.git/config': 'x', 'node_modules/x/i.js': 'x', '.DS_Store': 'x' }));
  assert.deepEqual(paths(files), ['img/a b.png', 'index.html']);
  const image = files.find((f) => f.path.endsWith('png'));
  assert.equal(image.encoding, 'base64');
  assert.deepEqual(new Uint8Array(Buffer.from(image.content, 'base64')), png);
});

test('the page is found when it has another name or sits one folder down', async () => {
  assert.deepEqual(paths(await readFolder(folder({ 'home.html': PAGE, 'a.css': '' }))), ['a.css', 'index.html']);
  assert.deepEqual(paths(await readFolder(folder({ 'Index.HTM': PAGE }))), ['index.html']);
  assert.deepEqual(paths(await readFolder(folder({ 'README.md': 'x', 'web/index.html': PAGE, 'web/a.js': '' }))), ['a.js', 'index.html']);
});

test('a source project uses its built folder, or says that it needs a build', async () => {
  const source = { 'package.json': '{}', 'index.html': '<div id=root></div><script type="module" src="/src/main.jsx"></script>', 'src/main.jsx': 'x' };
  await assert.rejects(readFolder(folder(source)), /has to be built first/);
  await assert.rejects(readFolder(folder({ 'package.json': '{}', 'src/index.js': '' })), /has to be built first/);
  assert.deepEqual(paths(await readFolder(folder({ ...source, 'dist/index.html': PAGE, 'dist/assets/a.js': '' }))), ['assets/a.js', 'index.html']);
});

test('unusable folders are refused with a reason', async () => {
  await assert.rejects(readFolder(folder({ '.DS_Store': 'x' })), /empty/);
  await assert.rejects(readFolder(folder({ 'a.txt': 'x' })), /No index\.html/);
  await assert.rejects(readFolder(folder({ 'a/index.html': 'x', 'b/index.html': 'x' })), /Several folders/);
  await assert.rejects(readFolder(folder({ 'index.html': 'x', 'big.bin': new Uint8Array(MAX_SITE_BYTES) })), /Too large/);
  await assert.rejects(readFolder(folder(Object.fromEntries([['index.html', 'x'], ...Array.from({ length: 300 }, (_, i) => [`${i}.txt`, 'x'])]))), /Too many files/);
});

test('single files are added, replace their namesake, and a lone page becomes index.html', async () => {
  const first = await addFiles(withSlots([]), [new File([PAGE], 'calculator (1).html'), new File(['b{}'], 'theme.css')]);
  assert.deepEqual(paths(first), ['index.html', 'theme.css']);
  assert.match(prepareSite(first, 's').files.find((f) => f.path === 'index.html').content, /href="theme\.css"/);

  const current = site({ 'index.html': 'old', 'css/theme.css': 'old' });
  const next = await addFiles(current, [new File(['new'], 'v2.html'), new File(['new'], 'theme.css')]);
  assert.deepEqual(next.map((f) => [f.path, f.content]), [['index.html', 'new'], ['css/theme.css', 'new']]);

  const pages = site({ 'index.html': 'home', 'about.html': 'old' });
  assert.deepEqual((await addFiles(pages, [new File(['new'], 'about.html')])).map((f) => f.content), ['home', 'new']);
  await assert.rejects(addFiles([], [new File([''], 'a.html'), new File([''], 'b.html')]), /index\.html/);
});

test('a page in an old charset is converted to UTF-8, declaration included', async () => {
  const bytes = Buffer.from('<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1"><p>caf\u00e9', 'latin1');
  const [file] = await readFolder(folder({ 'index.html': bytes }));
  assert.deepEqual([file.encoding, file.content], ['utf8', '<meta http-equiv="Content-Type" content="text/html; charset=utf-8"><p>caf\u00e9']);
});

test('boxes to paste into appear only for what the site lacks', () => {
  assert.deepEqual(withSlots([]).map((f) => f.path), ['index.html', 'style.css', 'script.js']);
  assert.deepEqual(withSlots(site({ 'z.html': 'x', 'app.js': 'x', 'index.html': 'x' })).map((f) => f.path), ['index.html', 'z.html', 'style.css', 'app.js']);
});

test('a refused large upload names the Nginx limit; other errors are passed on', () => {
  const big = [textFile('a', 'x'.repeat(3e6))];
  assert.match(saveErrorMessage({ status: 0, message: "Can't reach", name: 'ApiError' }, big, 'f'), /client_max_body_size/);
  assert.equal(saveErrorMessage({ status: 0, message: "Can't reach", name: 'ApiError' }, site({ a: 'x' }), 'f'), "Can't reach");
  assert.equal(saveErrorMessage(new TypeError('x'), big, 'f'), 'f');
});

// --- preview ------------------------------------------------------------------------

const decode = (url) => Buffer.from(url.split('base64,')[1], 'base64').toString();

test('the preview inlines css, scripts and images, also those a stylesheet loads', () => {
  const files = [...site({
    'index.html': '<html><head><link rel="stylesheet" href="css/a.css"></head><body style="background:url(img/b.png)"><img src="img/b.png"><script src="a.js"></script><a href="x">x</a></body></html>',
    'css/a.css': '@import "c.css"; h1{background:url("../img/b.png")} i{background:url(https://x.test/y.png)}', 'css/c.css': '@import "a.css"; b{}', 'a.js': 'go("é")',
  }), { path: 'img/b.png', content: 'iVBO', encoding: 'base64' }];
  const { html, urls } = buildPreview(files, 'index.html');
  const css = decode(/<link rel="stylesheet" href="([^"]+)"/.exec(html)[1]);
  assert.match(css, /@import url\(data:text\/css/);
  assert.match(css, /url\(data:image\/png;base64,iVBO\)/);
  assert.match(css, /https:\/\/x\.test\/y\.png/);
  assert.match(html, /<img src="data:image\/png;base64,iVBO">/);
  assert.match(html, /style="background:url\(data:image\/png;base64,iVBO\)"/);
  const script = /<script src="([^"]+)"/.exec(html)[1];
  assert.equal(decode(script), 'go("é")');
  assert.equal(urls.get(script), 'a.js');
});

test('modules that import each other go through an import map, merged with the page\'s own', () => {
  const { html } = buildPreview(site({
    'index.html': '<html><head><script type="importmap">{"imports":{"lib":"./js/lib.js","cdn":"https://x.test/c.js"}}</script></head><body><script type="module">import "./js/a.js";</script></body></html>',
    'js/a.js': "import { b } from './b.js'; export const a = 1;", 'js/b.js': "import { a } from './a.js'; export const b = 2;", 'js/lib.js': '',
  }), 'index.html');
  assert.equal(html.match(/type="importmap"/g).length, 1);
  const { imports } = JSON.parse(/type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.match(html, /import "site:\/js\/a\.js"/);
  assert.match(decode(imports['site:/js/a.js']), /from 'site:\/js\/b\.js'/);
  assert.match(imports.lib, /^data:text\/javascript/);
  assert.equal(imports.cdn, 'https://x.test/c.js');
});

test('the preview adds no lines, and file content cannot break out of the runtime script', () => {
  const { html } = buildPreview(site({ 'index.html': PAGE, 'data.json': '"</script><!--"', '</script>.html': '' }), 'index.html');
  assert.equal(html.split('\n').length, 1);
  const runtime = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
  assert.doesNotThrow(() => new vm.Script(runtime));
});

test('the runtime reports errors, emulates storage and cookies, serves local fetches and follows links', async () => {
  const { html } = buildPreview(site({ 'index.html': PAGE, 'about.html': 'x', 'data.json': '[1]' }), 'index.html');
  const sent = [];
  const listeners = {};
  const document = {};
  const window = { fetch: (input) => Promise.resolve(input) };
  Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  const context = vm.createContext({
    window, document, URL, Response, console: { error() {} }, parent: { postMessage: (m) => sent.push(m) },
    addEventListener: (type, fn) => { listeners[type] = fn; }, Error,
  });
  vm.runInContext(/<script>([\s\S]*?)<\/script>/.exec(html)[1], context);

  listeners.error({ message: 'boom', filename: 'data:x', lineno: 3 });
  vm.runInContext('console.error("bad", { a: 1 }, new Error("e"))', context);
  assert.deepEqual(sent.map((m) => m.message), ['boom', 'bad {"a":1} Error: e']);

  window.localStorage.setItem('k', 1);
  assert.equal(window.localStorage.getItem('k'), '1');
  assert.equal(window.localStorage.getItem('none'), null);
  document.cookie = 'a=b; path=/';
  assert.equal(document.cookie, 'a=b');

  assert.match(await window.fetch('data.json'), /^data:application\/json/);
  assert.equal((await window.fetch('/nope.json')).status, 404);
  assert.equal(await window.fetch('https://api.test/x'), 'https://api.test/x');

  const click = (href, protocol = 'https:') => {
    const link = { getAttribute: () => href, protocol };
    let prevented = false;
    listeners.click({ target: { closest: () => link }, preventDefault() { prevented = true; } });
    return { link, prevented };
  };
  assert.equal(click('about.html').prevented, true);
  assert.equal(sent.at(-1).page, 'about.html');
  assert.equal(click('#top').prevented, false);
  assert.equal(click('https://x.test').link.target, '_blank');
  click('missing.html');
  assert.match(sent.at(-1).message, /not in the site/);
});

test('the preview frame is sandboxed the same way by the control plane and by Vercel', () => {
  const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
  const csp = JSON.parse(read('../vercel.json')).headers[0].headers[0].value;
  assert.ok(read('../../control/src/index.js').includes(JSON.stringify(csp)));
  assert.match(csp, /^sandbox /);
  assert.doesNotMatch(csp + read('../src/components/SitePreview.jsx').match(/sandbox="[^"]*"/)[0], /allow-same-origin/);
});
