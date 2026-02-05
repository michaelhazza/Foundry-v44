import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { z } from 'zod';
import * as canonicalSchemasService from '../services/canonicalSchemas.service.js';

const router = Router();

// GET /api/canonical-schemas
router.get('/api/canonical-schemas', authenticate, async (req: Request, res: Response) => {
  try {
    const result = await canonicalSchemasService.listCanonicalSchemas(
      req.user!.organisationId,
      req.query
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list canonical schemas' });
  }
});

// POST /api/canonical-schemas
router.post(
  '/api/canonical-schemas',
  authenticate,
  requireRole('admin'),
  validateBody(
    z.object({
      name: z.string().min(1),
      schemaDefinition: z.record(z.unknown()),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const { name, schemaDefinition } = req.body;
      const schema = await canonicalSchemasService.createCanonicalSchema(
        req.user!.organisationId,
        name,
        schemaDefinition
      );
      res.status(201).json(schema);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create canonical schema' });
    }
  }
);

// GET /api/canonical-schemas/:schemaId
router.get(
  '/api/canonical-schemas/:schemaId',
  authenticate,
  validateParams('schemaId'),
  async (req: Request, res: Response) => {
    try {
      const schema = await canonicalSchemasService.getCanonicalSchema(
        req.user!.organisationId,
        req.params.schemaId
      );
      if (!schema) {
        res.status(404).json({ error: 'Canonical schema not found' });
        return;
      }
      res.json(schema);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get canonical schema' });
    }
  }
);

// PATCH /api/canonical-schemas/:schemaId
router.patch(
  '/api/canonical-schemas/:schemaId',
  authenticate,
  requireRole('admin'),
  validateParams('schemaId'),
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
      schemaDefinition: z.record(z.unknown()).optional(),
      isDefault: z.boolean().optional(),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const schema = await canonicalSchemasService.updateCanonicalSchema(
        req.user!.organisationId,
        req.params.schemaId,
        req.body
      );
      res.json(schema);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update canonical schema' });
    }
  }
);

// DELETE /api/canonical-schemas/:schemaId
router.delete(
  '/api/canonical-schemas/:schemaId',
  authenticate,
  requireRole('admin'),
  validateParams('schemaId'),
  async (req: Request, res: Response) => {
    try {
      await canonicalSchemasService.deleteCanonicalSchema(
        req.user!.organisationId,
        req.params.schemaId
      );
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete canonical schema' });
    }
  }
);

export default router;
