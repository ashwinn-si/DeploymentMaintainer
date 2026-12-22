import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { ZodError } from 'zod';
import { createAuthRouter } from './routes/auth.js';
import { createAccountRouter } from './routes/account.js';
import { createServersRouter } from './routes/servers.js';
import { createProxyHandler } from './routes/proxy.js';
import { requireAuth } from './middleware/auth.js';
import { createOriginCheck } from './middleware/originCheck.js';
import { createStatusCache } from './services/statusCache.js';
import { loadConfig } from './config.js';
import { connectDB, disconnectDB } from './db.js';
import { HttpError } from './lib/httpError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Keep in sync with web/vercel.json.
const SITE_PREVIEW_CSP = "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox; default-src * data: blob: 'unsafe-inline' 'unsafe-eval'; frame-ancestors 'self'";

export function createApp(config) {
  const app = express();
  const statusCache = createStatusCache();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cookieParser());

  // CORS (only when the UI is hosted on another origin) and the CSRF origin check run before
  // the proxy and every router so proxied/streamed responses and preflights are covered too.
  const corsOrigins = new Set(config.CORS_ORIGINS ?? []);
  const centralOrigins = new Set(config.SUPER_ADMIN_WEB_ORIGIN ?? []);
  // Hard-coded: ashwinsi.in and every subdomain of it (https only). Bearer token only, never cookies:
  // deployed apps live on sibling subdomains, so they must not get credentialed access.
  const ashwinsiOrigin = /^https:\/\/([a-z0-9-]+\.)*ashwinsi\.in(:\d+)?$/i;
  {
    const cookieUi = {
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Last-Event-ID'],
      exposedHeaders: ['Content-Disposition'],
      maxAge: 600,
    };
    // Admin Controller: bearer token in Authorization, no cookies, so no credentials.
    const centralUi = {
      ...cookieUi,
      credentials: false,
      allowedHeaders: ['Authorization', 'Content-Type', 'Last-Event-ID'],
    };
    app.use(
      '/api',
      cors((req, callback) => {
        const origin = req.get('origin');
        if (origin && corsOrigins.has(origin)) {
          const both = centralOrigins.has(origin);
          return callback(null, both ? { ...cookieUi, allowedHeaders: centralUi.allowedHeaders } : cookieUi);
        }
        if (origin && (centralOrigins.has(origin) || ashwinsiOrigin.test(origin))) return callback(null, centralUi);
        return callback(null, { origin: false });
      }),
    );
  }
  app.use('/api', createOriginCheck(config));

  // Mounted before express.json() so request bodies stream through untouched.
  app.all('/api/servers/:id/api/*rest', requireAuth(config), createProxyHandler(config, statusCache));

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/auth', createAuthRouter(config));
  app.use('/api/settings', createAccountRouter(config));
  app.use('/api/servers', createServersRouter(config, statusCache));

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  const webDist = path.join(__dirname, '..', '..', 'web', 'dist');
  if (fs.existsSync(webDist)) {
    app.use(express.static(webDist, {
      setHeaders(res, filePath) {
        // The frame that runs a pasted site's own scripts: they need a looser policy than the dashboard's, so the
        // page is sandboxed into an origin of its own, where the dashboard's cookies and API are out of reach.
        if (path.basename(filePath) !== 'site-preview.html') return;
        res.setHeader('Content-Security-Policy', SITE_PREVIEW_CSP);
      },
    }));
    app.use((req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: 'Validation failed', issues: err.issues });
    }
    const status = err.status ?? err.statusCode;
    const exposed = err instanceof HttpError ? err.expose !== false : err.expose === true;
    if (status && exposed) {
      return res.status(status).json({ error: err.message });
    }
    console.error(err.stack || err);
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

export async function main() {
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  await connectDB(config.MONGO_URI);

  const app = createApp(config);
  const server = app.listen(config.PORT, () => {
    console.log(`Control plane listening on port ${config.PORT}`);
  });

  // pm2 reload sends SIGINT, so this must actually drain rather than just exit.
  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down...`);
    await new Promise((resolve) => {
      server.close(resolve);
      // Idle keep-alive sockets would otherwise hold close() open indefinitely.
      server.closeIdleConnections?.();
      // Open SSE proxies never go idle; give them a moment, then cut them.
      setTimeout(() => server.closeAllConnections?.(), 2000).unref();
    });
    await disconnectDB();
    process.exit(0);
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
