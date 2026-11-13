import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.join(__dirname, '..', '.env'), quiet: true });

function boolFromEnv(defaultValue) {
  return z.preprocess((val) => {
    if (val === undefined) return defaultValue;
    if (typeof val === 'boolean') return val;
    const normalized = String(val).trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
    if (['false', '0', 'no', 'off'].includes(normalized)) return false;
    return val;
  }, z.boolean());
}

// Presence of non-defaulted fields is enforced per entrypoint via loadConfig({ require }).
const fieldSchemas = {
  PORT: z.coerce.number().int().positive().default(3000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  SERVER_ID: z
    .string()
    .regex(/^[A-Za-z0-9_-]{8,64}$/, 'SERVER_ID must be 8-64 characters: letters, digits, _ or -'),
  SERVER_SECRET: z.string().min(32, 'SERVER_SECRET must be at least 32 characters long'),
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'ENCRYPTION_KEY must be exactly 64 hex characters'),
  // Empty string counts as unset.
  GITHUB_TOKEN: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.string().min(1, 'GITHUB_TOKEN must not be empty').optional(),
  ),
  APPS_DIR: z.string().min(1, 'APPS_DIR is required'),
  NGINX_APPS_DIR: z.string().min(1, 'NGINX_APPS_DIR is required'),
  // Where static sites are published for Nginx to serve. Must be readable by the nginx user
  // (so not under a 750 home directory); defaults to a sibling of APPS_DIR.
  PUBLISHED_DIR: z.preprocess((v) => (v === '' ? undefined : v), z.string().min(1).optional()),
  APP_PORT_START: z.coerce.number().int().positive().default(4001),
  DEFAULT_NODE_VERSION: z.string().min(1).default('20'),
  NGINX_ENABLED: boolFromEnv(true),
  // Background health probing of every app. Off by default: it only helps apps that expose a health endpoint.
  HEALTH_MONITOR: boolFromEnv(false),
  // Per-app request analytics, read from Nginx access logs in ACCESS_LOG_DIR (see DEPLOYMENT.md 4.11).
  ANALYTICS_ENABLED: boolFromEnv(true),
  ACCESS_LOG_DIR: z.string().min(1).default('/var/log/nginx/deployer'),
  // Where pm2 writes app logs (and where pm2-logrotate leaves rotated files). Default: $PM2_HOME/logs or ~/.pm2/logs.
  PM2_LOG_DIR: z.string().min(1).optional(),
  NODE_ENV: z.string().min(1).default('development'),
  GIT_REMOTE_BASE: z.string().min(1).default('https://github.com'),
};

export const DEFAULT_REQUIRED = [
  'MONGO_URI',
  'SERVER_ID',
  'SERVER_SECRET',
  'ENCRYPTION_KEY',
  'APPS_DIR',
  'NGINX_APPS_DIR',
];

export class ConfigError extends Error {
  constructor(issues) {
    super(`Invalid configuration:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`);
    this.name = 'ConfigError';
    this.issues = issues;
  }
}

// Never wrap these in .optional(): zod would skip their defaults when the key is absent.
const ALWAYS_DEFAULTED = new Set([
  'PORT',
  'APP_PORT_START',
  'DEFAULT_NODE_VERSION',
  'NGINX_ENABLED',
  'HEALTH_MONITOR',
  'ANALYTICS_ENABLED',
  'ACCESS_LOG_DIR',
  'NODE_ENV',
  'GIT_REMOTE_BASE',
]);

function buildSchema(require) {
  const shape = {};
  for (const [key, schema] of Object.entries(fieldSchemas)) {
    if (ALWAYS_DEFAULTED.has(key)) {
      shape[key] = schema;
    } else {
      shape[key] = require.includes(key) ? schema : schema.optional();
    }
  }
  return z.object(shape).loose();
}

export function loadConfig({ require = DEFAULT_REQUIRED } = {}) {
  const schema = buildSchema(require);
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new ConfigError(issues);
  }
  return Object.freeze({ ...result.data });
}
