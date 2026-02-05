import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { z } from 'zod';
import * as organisationsService from '../services/organisations.service.js';

const router = Router();

// GET /api/organisation
router.get('/api/organisation', authenticate, async (req: Request, res: Response) => {
  try {
    const organisation = await organisationsService.getOrganisation(req.user!.organisationId);
    res.json(organisation);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get organisation' });
  }
});

// PATCH /api/organisation
router.patch(
  '/api/organisation',
  authenticate,
  requireRole('admin'),
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const organisation = await organisationsService.updateOrganisation(
        req.user!.organisationId,
        req.body
      );
      res.json(organisation);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update organisation' });
    }
  }
);

export default router;
