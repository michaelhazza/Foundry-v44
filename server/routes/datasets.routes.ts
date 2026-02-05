import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateProjectAccess } from '../middleware/validate.js';
import * as datasetsService from '../services/datasets.service.js';

const router = Router();

// GET /api/projects/:projectId/datasets
router.get(
  '/api/projects/:projectId/datasets',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const result = await datasetsService.listDatasets(
        req.user!.organisationId,
        req.params.projectId,
        req.query
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to list datasets' });
    }
  }
);

// GET /api/projects/:projectId/datasets/:datasetId
router.get(
  '/api/projects/:projectId/datasets/:datasetId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const dataset = await datasetsService.getDataset(
        req.user!.organisationId,
        req.params.projectId,
        req.params.datasetId
      );
      if (!dataset) {
        res.status(404).json({ error: 'Dataset not found' });
        return;
      }
      res.json(dataset);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get dataset' });
    }
  }
);

// GET /api/projects/:projectId/datasets/:datasetId/download
router.get(
  '/api/projects/:projectId/datasets/:datasetId/download',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const { filePath, name } = await datasetsService.downloadDataset(
        req.user!.organisationId,
        req.params.projectId,
        req.params.datasetId
      );
      res.download(filePath, name);
    } catch (error) {
      if (error instanceof Error && error.message === 'Dataset not found') {
        res.status(404).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to download dataset' });
    }
  }
);

// DELETE /api/projects/:projectId/datasets/:datasetId
router.delete(
  '/api/projects/:projectId/datasets/:datasetId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      await datasetsService.deleteDataset(
        req.user!.organisationId,
        req.params.projectId,
        req.params.datasetId
      );
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete dataset' });
    }
  }
);

export default router;
