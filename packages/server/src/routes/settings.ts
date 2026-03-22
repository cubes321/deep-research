import { Router } from 'express';
import { getAllSettings, setSetting } from '../db/repository.js';

const ALLOWED_SETTING_KEYS = new Set([
  'lmStudioUrl',
  'llmApiKey',
  'searchProvider',
  'braveApiKey',
  'tavilyApiKey',
  'searxngUrl',
  'agentConcurrency',
]);

const router = Router();

router.get('/settings', (_req, res) => {
  const settings = getAllSettings();
  res.json({ settings });
});

router.put('/settings', (req, res) => {
  const updates = req.body as Record<string, string>;
  const invalidKeys = Object.keys(updates).filter((k) => !ALLOWED_SETTING_KEYS.has(k));
  if (invalidKeys.length > 0) {
    res.status(400).json({ error: `Invalid setting keys: ${invalidKeys.join(', ')}` });
    return;
  }
  for (const [key, value] of Object.entries(updates)) {
    setSetting(key, String(value));
  }
  const settings = getAllSettings();
  res.json({ settings });
});

export { router as settingsRouter };
