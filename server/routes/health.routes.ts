import { Router, Request, Response } from 'express';
import * as healthService from '../services/health.service.js';

const router = Router();

router.get('/health', async (_req: Request, res: Response) => {
  try {
    const result = await healthService.checkHealth();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Health check failed' });
  }
});

export default router;
