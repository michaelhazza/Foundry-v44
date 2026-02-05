import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateProjectAccess } from '../middleware/validate.js';
import { z } from 'zod';
import * as fieldMappingsService from '../services/fieldMappings.service.js';

const router = Router();

// GET /api/projects/:projectId/field-mappings
router.get(
  '/api/projects/:projectId/field-mappings',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const result = await fieldMappingsService.listFieldMappings(
        req.user!.organisationId,
        req.params.projectId,
        req.query
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Failed to list field mappings' });
    }
  }
);

// POST /api/projects/:projectId/field-mappings
router.post(
  '/api/projects/:projectId/field-mappings',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      dataSourceId: z.string().min(1),
      canonicalSchemaId: z.string().min(1),
      name: z.string().min(1),
      mappingConfig: z.record(z.unknown()),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const { dataSourceId, canonicalSchemaId, name, mappingConfig } = req.body;
      const mapping = await fieldMappingsService.createFieldMapping(
        req.user!.organisationId,
        req.params.projectId,
        req.user!.id,
        dataSourceId,
        canonicalSchemaId,
        name,
        mappingConfig
      );
      res.status(201).json(mapping);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create field mapping' });
    }
  }
);

// GET /api/projects/:projectId/field-mappings/:mappingId
router.get(
  '/api/projects/:projectId/field-mappings/:mappingId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const mapping = await fieldMappingsService.getFieldMapping(
        req.user!.organisationId,
        req.params.projectId,
        req.params.mappingId
      );
      if (!mapping) {
        res.status(404).json({ error: 'Field mapping not found' });
        return;
      }
      res.json(mapping);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get field mapping' });
    }
  }
);

// PATCH /api/projects/:projectId/field-mappings/:mappingId
router.patch(
  '/api/projects/:projectId/field-mappings/:mappingId',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
      mappingConfig: z.record(z.unknown()).optional(),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const mapping = await fieldMappingsService.updateFieldMapping(
        req.user!.organisationId,
        req.params.projectId,
        req.params.mappingId,
        req.body
      );
      res.json(mapping);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update field mapping' });
    }
  }
);

// DELETE /api/projects/:projectId/field-mappings/:mappingId
router.delete(
  '/api/projects/:projectId/field-mappings/:mappingId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      await fieldMappingsService.deleteFieldMapping(
        req.user!.organisationId,
        req.params.projectId,
        req.params.mappingId
      );
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete field mapping' });
    }
  }
);

export default router;
