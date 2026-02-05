import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { z } from 'zod';
import * as usersService from '../services/users.service.js';

const router = Router();

// GET /api/users
router.get('/api/users', authenticate, requireRole('admin'), async (req: Request, res: Response) => {
  try {
    const result = await usersService.listUsers(req.user!.organisationId, req.query);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list users' });
  }
});

// POST /api/users
router.post(
  '/api/users',
  authenticate,
  requireRole('admin'),
  validateBody(
    z.object({
      email: z.string().email(),
      role: z.string().min(1),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const { email, role } = req.body;
      const user = await usersService.inviteUser(req.user!.organisationId, email, role);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof Error && error.message === 'User already exists') {
        res.status(409).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to invite user' });
    }
  }
);

// GET /api/users/:userId
router.get('/api/users/:userId', authenticate, validateParams('userId'), async (req: Request, res: Response) => {
  try {
    const user = await usersService.getUser(req.user!.organisationId, req.params.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// PATCH /api/users/:userId
router.patch(
  '/api/users/:userId',
  authenticate,
  validateParams('userId'),
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
      role: z.string().min(1).optional(),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const user = await usersService.updateUser(
        req.user!.organisationId,
        req.params.userId,
        req.user!.id,
        req.user!.role,
        req.body
      );
      res.json(user);
    } catch (error) {
      if (error instanceof Error && error.message === 'Insufficient permissions') {
        res.status(403).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to update user' });
    }
  }
);

// DELETE /api/users/:userId
router.delete(
  '/api/users/:userId',
  authenticate,
  requireRole('admin'),
  validateParams('userId'),
  async (req: Request, res: Response) => {
    try {
      await usersService.deleteUser(req.user!.organisationId, req.params.userId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete user' });
    }
  }
);

export default router;
