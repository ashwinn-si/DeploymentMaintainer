import os from 'node:os';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { getTokenInfo } from '../services/github.js';
import { getServerSettings, updateServerSettings, DEPLOY_QUEUE_MODES } from '../services/serverSettings.js';
import { getQueueLength } from '../services/deployer.js';

const deploySettingsSchema = z.object({ deployQueueMode: z.enum(DEPLOY_QUEUE_MODES) });

export function createSettingsRouter(config) {
  const router = Router();
  router.use(requireAuth(config));

  router.get('/info', async (req, res) => {
    let github;
    try {
      github = await getTokenInfo(config);
    } catch (err) {
      github = { error: err.message };
    }
    res.json({
      github,
      appsDir: config.APPS_DIR,
      nginxEnabled: config.NGINX_ENABLED,
      domainHint: null,
      serverId: config.SERVER_ID,
      hostname: os.hostname(),
    });
  });

  router.get('/deploy', async (req, res) => {
    res.json({ ...(await getServerSettings()), queued: getQueueLength() });
  });

  router.patch('/deploy', async (req, res) => {
    const body = deploySettingsSchema.parse(req.body);
    res.json({ ...(await updateServerSettings(body)), queued: getQueueLength() });
  });

  return router;
}
