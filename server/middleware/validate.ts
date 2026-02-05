import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { db } from '../db/index.js';
import { projects } from '../db/schema/index.js';
import { eq, and, isNull } from 'drizzle-orm';

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: 'Validation failed',
          details: error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
        return;
      }
      next(error);
    }
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function validateProjectAccess(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { projectId } = req.params;
  const organisationId = req.user?.organisationId;

  if (!organisationId || !projectId) {
    res.status(400).json({ error: 'Missing project or organisation context' });
    return;
  }

  if (!UUID_REGEX.test(projectId)) {
    res.status(400).json({ error: 'Invalid projectId format' });
    return;
  }

  try {
    const [project] = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.id, projectId),
          eq(projects.organisationId, organisationId),
          isNull(projects.deletedAt)
        )
      )
      .limit(1);

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    next();
  } catch (error: any) {
    if (error?.code === '22P02') {
      res.status(400).json({ error: 'Invalid parameter format' });
      return;
    }
    res.status(500).json({ error: 'Failed to validate project access' });
  }
}

export function validateParams(...paramNames: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    for (const name of paramNames) {
      const value = req.params[name];
      if (value && !UUID_REGEX.test(value)) {
        res.status(400).json({ error: `Invalid ${name} format` });
        return;
      }
    }
    next();
  };
}
