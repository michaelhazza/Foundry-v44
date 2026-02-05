import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateProjectAccess } from '../middleware/validate.js';
import { z } from 'zod';
import * as deIdentificationConfigsService from '../services/deIdentificationConfigs.service.js';

const router = Router();

// GET /api/projects/:projectId/deid-configs
router.get(
  '/api/projects/:projectId/deid-configs',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const result = await deIdentificationConfigsService.listDeIdentificationConfigs(
        req.user!.organisationId,
        req.params.projectId,
        req.query
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to list de-identification configs' });
    }
  }
);

// POST /api/projects/:projectId/deid-configs
router.post(
  '/api/projects/:projectId/deid-configs',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      name: z.string().min(1),
      rules: z.array(z.record(z.unknown())),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const { name, rules } = req.body;
      const config = await deIdentificationConfigsService.createDeIdentificationConfig(
        req.user!.organisationId,
        req.params.projectId,
        req.user!.id,
        name,
        rules
      );
      res.status(201).json(config);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create de-identification config' });
    }
  }
);

// GET /api/projects/:projectId/deid-configs/:configId
router.get(
  '/api/projects/:projectId/deid-configs/:configId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const config = await deIdentificationConfigsService.getDeIdentificationConfig(
        req.user!.organisationId,
        req.params.projectId,
        req.params.configId
      );
      if (!config) {
        res.status(404).json({ error: 'De-identification config not found' });
        return;
      }
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get de-identification config' });
    }
  }
);

// PATCH /api/projects/:projectId/deid-configs/:configId
router.patch(
  '/api/projects/:projectId/deid-configs/:configId',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
      rules: z.array(z.record(z.unknown())).optional(),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const config = await deIdentificationConfigsService.updateDeIdentificationConfig(
        req.user!.organisationId,
        req.params.projectId,
        req.params.configId,
        req.body
      );
      res.json(config);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update de-identification config' });
    }
  }
);

// DELETE /api/projects/:projectId/deid-configs/:configId
router.delete(
  '/api/projects/:projectId/deid-configs/:configId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      await deIdentificationConfigsService.deleteDeIdentificationConfig(
        req.user!.organisationId,
        req.params.projectId,
        req.params.configId
      );
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete de-identification config' });
    }
  }
);

export default router;
