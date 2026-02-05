import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody, validateProjectAccess } from '../middleware/validate.js';
import { z } from 'zod';
import * as projectsService from '../services/projects.service.js';

const router = Router();

// GET /api/projects
router.get('/api/projects', authenticate, async (req: Request, res: Response) => {
  try {
    const result = await projectsService.listProjects(req.user!.organisationId, req.query);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list projects' });
  }
});

// POST /api/projects
router.post(
  '/api/projects',
  authenticate,
  validateBody(
    z.object({
      name: z.string().min(1),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const project = await projectsService.createProject(
        req.user!.organisationId,
        req.user!.id,
        req.body.name
      );
      res.status(201).json(project);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create project' });
    }
  }
);

// GET /api/projects/:projectId
router.get(
  '/api/projects/:projectId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const project = await projectsService.getProject(
        req.user!.organisationId,
        req.params.projectId
      );
      if (!project) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get project' });
    }
  }
);

// PATCH /api/projects/:projectId
router.patch(
  '/api/projects/:projectId',
  authenticate,
  validateProjectAccess,
  validateBody(
    z.object({
      name: z.string().min(1).optional(),
      status: z.enum(['draft', 'active', 'archived']).optional(),
    })
  ),
  async (req: Request, res: Response) => {
    try {
      const project = await projectsService.updateProject(
        req.user!.organisationId,
        req.params.projectId,
        req.body
      );
      res.json(project);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update project' });
    }
  }
);

// DELETE /api/projects/:projectId
router.delete(
  '/api/projects/:projectId',
  authenticate,
  validateProjectAccess,
  async (req: Request, res: Response) => {
    try {
      await projectsService.deleteProject(req.user!.organisationId, req.params.projectId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete project' });
    }
  }
);

export default router;
