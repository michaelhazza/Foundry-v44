import { db } from '../db/index.js';
import { fieldMappings, projects } from '../db/schema/index.js';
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
 * Indirect tenant scoping: fieldMappings -> projects -> organisations.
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

export async function listFieldMappings(
  organisationId: string,
  projectId: string,
  query: any,
) {
  await verifyProjectAccess(organisationId, projectId);

  const { limit, offset, page } = parsePagination(query);

  const condition = and(
    eq(fieldMappings.projectId, projectId),
    isNull(fieldMappings.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(fieldMappings)
      .where(condition)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(fieldMappings)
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

export async function createFieldMapping(
  organisationId: string,
  projectId: string,
  userId: string,
  dataSourceId: string,
  canonicalSchemaId: string,
  name: string,
  mappingConfig: unknown,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [mapping] = await db
    .insert(fieldMappings)
    .values({
      projectId,
      dataSourceId,
      canonicalSchemaId,
      name,
      version: 1,
      mappingConfig,
      mappingConfigVersion: 1,
      createdByUserId: userId,
    })
    .returning();

  return mapping;
}

export async function getFieldMapping(
  organisationId: string,
  projectId: string,
  mappingId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [mapping] = await db
    .select()
    .from(fieldMappings)
    .where(
      and(
        eq(fieldMappings.id, mappingId),
        eq(fieldMappings.projectId, projectId),
        isNull(fieldMappings.deletedAt),
      ),
    )
    .limit(1);

  if (!mapping) {
    throw createError(404, 'Field mapping not found');
  }

  return mapping;
}

export async function updateFieldMapping(
  organisationId: string,
  projectId: string,
  mappingId: string,
  updates: { name?: string; mappingConfig?: unknown },
) {
  await verifyProjectAccess(organisationId, projectId);

  // Fetch existing to bump version if mappingConfig changes
  const [existing] = await db
    .select()
    .from(fieldMappings)
    .where(
      and(
        eq(fieldMappings.id, mappingId),
        eq(fieldMappings.projectId, projectId),
        isNull(fieldMappings.deletedAt),
      ),
    )
    .limit(1);

  if (!existing) {
    throw createError(404, 'Field mapping not found');
  }

  const setData: Record<string, unknown> = { ...updates, updatedAt: new Date() };
  if (updates.mappingConfig !== undefined) {
    setData.mappingConfigVersion = (existing.mappingConfigVersion || 0) + 1;
  }

  const [mapping] = await db
    .update(fieldMappings)
    .set(setData)
    .where(
      and(
        eq(fieldMappings.id, mappingId),
        eq(fieldMappings.projectId, projectId),
        isNull(fieldMappings.deletedAt),
      ),
    )
    .returning();

  return mapping;
}

export async function deleteFieldMapping(
  organisationId: string,
  projectId: string,
  mappingId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [mapping] = await db
    .update(fieldMappings)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(fieldMappings.id, mappingId),
        eq(fieldMappings.projectId, projectId),
        isNull(fieldMappings.deletedAt),
      ),
    )
    .returning();

  if (!mapping) {
    throw createError(404, 'Field mapping not found');
  }

  return { success: true };
}
