import { Router } from 'express';
import { serverConfig } from '../config.js';

const router = Router();

router.get('/models', async (_req, res, next) => {
  try {
    const response = await fetch(`${serverConfig.lmStudioUrl}/v1/models`);
    if (!response.ok) {
      throw new Error(`LM Studio returned ${response.status}`);
    }
    const data = await response.json() as { data: { id: string }[] };
    const models = data.data.map((m) => ({ id: m.id, name: m.id }));
    res.json({ models });
  } catch (err) {
    if (err instanceof TypeError && err.message.includes('fetch')) {
      res.status(503).json({ error: 'Cannot connect to LM Studio. Is it running?' });
    } else {
      next(err);
    }
  }
});

export { router as modelsRouter };
