import { db } from '../db/index.js';
import {
  projects,
  dataSources,
  fieldMappings,
  deIdentificationConfigs,
  processingJobs,
  datasets,
} from '../db/schema/index.js';
import { eq, and, isNull, sql } from 'drizzle-orm';

function createError(status: number, message: string): Error & { status: number } {
  const error = new Error(message) as Error & { status: number };
  error.status = status;
  return error;
}

function parsePagination(query: any): { limit: number; offset: number; page: number } {
  const page = Math.max(1, parseInt(query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || '20', 10)));
  return { limit, offset: (page - 1) * limit, page };
}

// Valid state transitions: draft->active, active->archived, draft->archived
const VALID_TRANSITIONS: Record<string, string[]> = {
  draft: ['active', 'archived'],
  active: ['archived'],
  archived: [],
};

export async function listProjects(organisationId: string, query: any) {
  const { limit, offset, page } = parsePagination(query);

  const condition = and(
    eq(projects.organisationId, organisationId),
    isNull(projects.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db.select().from(projects).where(condition).limit(limit).offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(projects)
      .where(condition),
  ]);

  const total = countResult[0].count;

  return {
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function createProject(
  organisationId: string,
  userId: string,
  name: string,
) {
  const [project] = await db
    .insert(projects)
    .values({
      organisationId,
      name,
      status: 'draft',
      createdByUserId: userId,
    })
    .returning();

  return project;
}

export async function getProject(organisationId: string, projectId: string) {
  const [project] = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.organisationId, organisationId),
        isNull(projects.deletedAt),
      ),
    )
    .limit(1);

  if (!project) {
    throw createError(404, 'Project not found');
  }

  return project;
}

export async function updateProject(
  organisationId: string,
  projectId: string,
  updates: { name?: string; status?: string },
) {
  const [current] = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.organisationId, organisationId),
        isNull(projects.deletedAt),
      ),
    )
    .limit(1);

  if (!current) {
    throw createError(404, 'Project not found');
  }

  // Enforce state transition rules
  if (updates.status && updates.status !== current.status) {
    const allowed = VALID_TRANSITIONS[current.status] || [];
    if (!allowed.includes(updates.status)) {
      throw createError(
        400,
        `Invalid status transition from '${current.status}' to '${updates.status}'`,
      );
    }
  }

  // Build typed set payload
  const setData: Record<string, unknown> = { updatedAt: new Date() };
  if (updates.name !== undefined) {
    setData.name = updates.name;
  }
  if (updates.status !== undefined) {
    setData.status = updates.status as 'draft' | 'active' | 'archived';
  }

  const [project] = await db
    .update(projects)
    .set(setData)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.organisationId, organisationId),
        isNull(projects.deletedAt),
      ),
    )
    .returning();

  return project;
}

export async function deleteProject(organisationId: string, projectId: string) {
  const [project] = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.organisationId, organisationId),
        isNull(projects.deletedAt),
      ),
    )
    .limit(1);

  if (!project) {
    throw createError(404, 'Project not found');
  }

  const now = new Date();

  // Cascade soft-delete all child entities within a transaction
  // Order: leaf entities first, then parent
  await db.transaction(async (tx) => {
    // 1. Datasets (leaf)
    await tx
      .update(datasets)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(eq(datasets.projectId, projectId), isNull(datasets.deletedAt)),
      );

    // 2. Processing jobs
    await tx
      .update(processingJobs)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(processingJobs.projectId, projectId),
          isNull(processingJobs.deletedAt),
        ),
      );

    // 3. De-identification configs
    await tx
      .update(deIdentificationConfigs)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(deIdentificationConfigs.projectId, projectId),
          isNull(deIdentificationConfigs.deletedAt),
        ),
      );

    // 4. Field mappings
    await tx
      .update(fieldMappings)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(fieldMappings.projectId, projectId),
          isNull(fieldMappings.deletedAt),
        ),
      );

    // 5. Data sources
    await tx
      .update(dataSources)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(dataSources.projectId, projectId),
          isNull(dataSources.deletedAt),
        ),
      );

    // 6. The project itself
    await tx
      .update(projects)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(projects.id, projectId));
  });

  return { success: true };
}
