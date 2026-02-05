import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateProjectAccess } from '../middleware/validate.js';
import { z } from 'zod';
import * as processingJobsService from '../services/processingJobs.service.js';

const router = Router();

// GET /api/projects/:projectId/processing-jobs
router.get(
  '/api/projects/:projectId/processing-jobs',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const result = await processingJobsService.listProcessingJobs(
        req.user!.organisationId,
        req.params.projectId,
        req.query
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to list processing jobs' });
    }
  }
);

// POST /api/projects/:projectId/processing-jobs
router.post(
  '/api/projects/:projectId/processing-jobs',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      dataSourceId: z.string().min(1),
      fieldMappingId: z.string().min(1),
      deIdentificationConfigId: z.string().min(1).optional(),
      outputFormat: z.string().min(1),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const { dataSourceId, fieldMappingId, deIdentificationConfigId, outputFormat } = req.body;
      const job = await processingJobsService.createProcessingJob(
        req.user!.organisationId,
        req.params.projectId,
        req.user!.id,
        dataSourceId,
        fieldMappingId,
        deIdentificationConfigId,
        outputFormat
      );
      res.status(201).json(job);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create processing job' });
    }
  }
);

// GET /api/projects/:projectId/processing-jobs/:jobId
router.get(
  '/api/projects/:projectId/processing-jobs/:jobId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const job = await processingJobsService.getProcessingJob(
        req.user!.organisationId,
        req.params.projectId,
        req.params.jobId
      );
      if (!job) {
        res.status(404).json({ error: 'Processing job not found' });
        return;
      }
      res.json(job);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get processing job' });
    }
  }
);

// POST /api/projects/:projectId/processing-jobs/:jobId/cancel
router.post(
  '/api/projects/:projectId/processing-jobs/:jobId/cancel',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const job = await processingJobsService.cancelProcessingJob(
        req.user!.organisationId,
        req.params.projectId,
        req.params.jobId
      );
      res.json(job);
    } catch (error) {
      res.status(500).json({ error: 'Failed to cancel processing job' });
    }
  }
);

export default router;
