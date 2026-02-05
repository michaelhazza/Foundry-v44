import { db } from '../db/index.js';
import { deIdentificationConfigs, projects } from '../db/schema/index.js';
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

/**
 * Verify the project exists and belongs to the given organisation.
 * Indirect tenant scoping: deIdentificationConfigs -> projects -> organisations.
 */
async function verifyProjectAccess(organisationId: string, projectId: string) {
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

export async function listDeIdentificationConfigs(
  organisationId: string,
  projectId: string,
  query: any,
) {
  await verifyProjectAccess(organisationId, projectId);

  const { limit, offset, page } = parsePagination(query);

  const condition = and(
    eq(deIdentificationConfigs.projectId, projectId),
    isNull(deIdentificationConfigs.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(deIdentificationConfigs)
      .where(condition)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(deIdentificationConfigs)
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

export async function createDeIdentificationConfig(
  organisationId: string,
  projectId: string,
  userId: string,
  name: string,
  rules: unknown,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [config] = await db
    .insert(deIdentificationConfigs)
    .values({
      projectId,
      name,
      version: 1,
      rules,
      rulesVersion: 1,
      createdByUserId: userId,
    })
    .returning();

  return config;
}

export async function getDeIdentificationConfig(
  organisationId: string,
  projectId: string,
  configId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [config] = await db
    .select()
    .from(deIdentificationConfigs)
    .where(
      and(
        eq(deIdentificationConfigs.id, configId),
        eq(deIdentificationConfigs.projectId, projectId),
        isNull(deIdentificationConfigs.deletedAt),
      ),
    )
    .limit(1);

  if (!config) {
    throw createError(404, 'De-identification config not found');
  }

  return config;
}

export async function updateDeIdentificationConfig(
  organisationId: string,
  projectId: string,
  configId: string,
  updates: { name?: string; rules?: unknown },
) {
  await verifyProjectAccess(organisationId, projectId);

  // Fetch existing to bump version if rules change
  const [existing] = await db
    .select()
    .from(deIdentificationConfigs)
    .where(
      and(
        eq(deIdentificationConfigs.id, configId),
        eq(deIdentificationConfigs.projectId, projectId),
        isNull(deIdentificationConfigs.deletedAt),
      ),
    )
    .limit(1);

  if (!existing) {
    throw createError(404, 'De-identification config not found');
  }

  const setData: Record<string, unknown> = { ...updates, updatedAt: new Date() };
  if (updates.rules !== undefined) {
    setData.rulesVersion = (existing.rulesVersion || 0) + 1;
  }

  const [config] = await db
    .update(deIdentificationConfigs)
    .set(setData)
    .where(
      and(
        eq(deIdentificationConfigs.id, configId),
        eq(deIdentificationConfigs.projectId, projectId),
        isNull(deIdentificationConfigs.deletedAt),
      ),
    )
    .returning();

  return config;
}

export async function deleteDeIdentificationConfig(
  organisationId: string,
  projectId: string,
  configId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [config] = await db
    .update(deIdentificationConfigs)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(deIdentificationConfigs.id, configId),
        eq(deIdentificationConfigs.projectId, projectId),
        isNull(deIdentificationConfigs.deletedAt),
      ),
    )
    .returning();

  if (!config) {
    throw createError(404, 'De-identification config not found');
  }

  return { success: true };
}
