import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import zlib from 'node:zlib';

// pm2 writes <name>-out.log / <name>-error.log. pm2-logrotate renames a full file to
// <name>-out__<YYYY-MM-DD_HH-mm-ss>.log (optionally .gz) and starts a fresh one, so a rotated file's
// mtime is the moment it was rotated: it holds the output written between the previous rotation and then.
const STREAMS = { out: 'out', err: 'error' };
const TS_RE = /^\[?(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?: ?(?:Z|[+-]\d{2}:?\d{2}))?)\]?/;

export function logDir(config) {
  return config.PM2_LOG_DIR || path.join(process.env.PM2_HOME || path.join(os.homedir(), '.pm2'), 'logs');
}

function fileBelongs(file, base) {
  return file === `${base}.log` || (file.startsWith(`${base}__`) && /\.log(\.gz)?$/.test(file));
}

// Files for one stream, oldest first. `coversFrom` is when each file started receiving output
// (the previous file's mtime; unknown for the oldest one).
export async function listLogFiles(dir, pm2Name, stream) {
  const base = `${pm2Name}-${STREAMS[stream]}`;
  let names;
  try {
    names = await fsp.readdir(dir);
  } catch {
    return [];
  }
  const files = [];
  for (const name of names.filter((n) => fileBelongs(n, base))) {
    try {
      const stat = await fsp.stat(path.join(dir, name));
      if (stat.isFile()) {
        files.push({ name, path: path.join(dir, name), stream, size: stat.size, modifiedMs: stat.mtimeMs, current: name === `${base}.log`, gzip: name.endsWith('.gz') });
      }
    } catch {
      // vanished mid-listing (rotation)
    }
  }
  files.sort((a, b) => a.modifiedMs - b.modifiedMs);
  return files.map((f, i) => ({ ...f, coversFromMs: i === 0 ? null : files[i - 1].modifiedMs }));
}

// Rotation summary shown in the UI: files with the window each covers, and the average rotation interval.
export async function describeRotation(dir, pm2Name) {
  const files = [...(await listLogFiles(dir, pm2Name, 'out')), ...(await listLogFiles(dir, pm2Name, 'err'))];
  const rotated = files.filter((f) => !f.current);
  const stamps = rotated.filter((f) => f.stream === 'out').map((f) => f.modifiedMs);
  const gaps = stamps.slice(1).map((t, i) => t - stamps[i]);
  return {
    dir,
    files: files.map((f) => ({
      name: f.name,
      stream: f.stream,
      size: f.size,
      rotated: !f.current,
      from: f.coversFromMs === null ? null : new Date(f.coversFromMs).toISOString(),
      to: f.current ? null : new Date(f.modifiedMs).toISOString(),
      modifiedAt: new Date(f.modifiedMs).toISOString(),
    })),
    averageRotationMs: gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null,
  };
}

// Files whose coverage window overlaps [from, to] (either bound may be null = open).
export function selectFiles(files, from, to) {
  const f = from?.getTime();
  const t = to?.getTime();
  return files.filter((file) => {
    if (f !== undefined && !file.current && file.modifiedMs < f) return false;
    if (t !== undefined && file.coversFromMs !== null && file.coversFromMs > t) return false;
    return true;
  });
}

function lineTime(line) {
  const m = line.match(TS_RE);
  if (!m) return null;
  const ms = new Date(m[1]).getTime();
  return Number.isNaN(ms) ? null : ms;
}

// Yields the lines of one file inside [from, to]. Lines carrying a timestamp are compared; lines without
// one (stack-trace continuations, or apps that log no times) follow the verdict of the line before them
// and are kept when the file has not shown a timestamp yet.
export async function* filterLines(file, from, to) {
  const input = file.gzip ? fs.createReadStream(file.path).pipe(zlib.createGunzip()) : fs.createReadStream(file.path);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const f = from?.getTime();
  const t = to?.getTime();
  let keep = true;
  try {
    for await (const line of rl) {
      const ms = lineTime(line);
      if (ms !== null) keep = (f === undefined || ms >= f) && (t === undefined || ms <= t);
      if (keep) yield line;
    }
  } finally {
    rl.close();
    input.destroy();
  }
}
