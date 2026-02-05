import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateProjectAccess } from '../middleware/validate.js';
import { multerUpload } from '../middleware/upload.js';
import { z } from 'zod';
import * as dataSourcesService from '../services/dataSources.service.js';

const router = Router();

// GET /api/projects/:projectId/data-sources
router.get(
  '/api/projects/:projectId/data-sources',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const result = await dataSourcesService.listDataSources(
        req.user!.organisationId,
        req.params.projectId,
        req.query
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to list data sources' });
    }
  }
);

// POST /api/projects/:projectId/data-sources/upload
router.post(
  '/api/projects/:projectId/data-sources/upload',
  authenticate,
  validateProjectAccess,
  multerUpload,
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'File is required' });
        return;
      }
      const dataSource = await dataSourcesService.uploadDataSource(
        req.user!.organisationId,
        req.params.projectId,
        req.user!.id,
        req.file,
        req.body.name
      );
      res.status(201).json(dataSource);
    } catch (error) {
      res.status(500).json({ error: 'Failed to upload data source' });
    }
  }
);

// POST /api/projects/:projectId/data-sources/api-connection
router.post(
  '/api/projects/:projectId/data-sources/api-connection',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      name: z.string().min(1),
      provider: z.string().min(1),
      apiConfig: z.record(z.unknown()),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const { name, provider, apiConfig } = req.body;
      const dataSource = await dataSourcesService.createApiConnection(
        req.user!.organisationId,
        req.params.projectId,
        req.user!.id,
        name,
        provider,
        apiConfig
      );
      res.status(201).json(dataSource);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create API connection' });
    }
  }
);

// GET /api/projects/:projectId/data-sources/:dataSourceId
router.get(
  '/api/projects/:projectId/data-sources/:dataSourceId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const dataSource = await dataSourcesService.getDataSource(
        req.user!.organisationId,
        req.params.projectId,
        req.params.dataSourceId
      );
      if (!dataSource) {
        res.status(404).json({ error: 'Data source not found' });
        return;
      }
      res.json(dataSource);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get data source' });
    }
  }
);

// PATCH /api/projects/:projectId/data-sources/:dataSourceId
router.patch(
  '/api/projects/:projectId/data-sources/:dataSourceId',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
      status: z.enum(['pending', 'ready', 'error']).optional(),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const dataSource = await dataSourcesService.updateDataSource(
        req.user!.organisationId,
        req.params.projectId,
        req.params.dataSourceId,
        req.body
      );
      res.json(dataSource);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update data source' });
    }
  }
);

// DELETE /api/projects/:projectId/data-sources/:dataSourceId
router.delete(
  '/api/projects/:projectId/data-sources/:dataSourceId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      await dataSourcesService.deleteDataSource(
        req.user!.organisationId,
        req.params.projectId,
        req.params.dataSourceId
      );
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete data source' });
    }
  }
);

export default router;
