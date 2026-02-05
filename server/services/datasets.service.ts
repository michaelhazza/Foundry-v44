import { db } from '../db/index.js';
import { datasets, projects } from '../db/schema/index.js';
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
 * Indirect tenant scoping: datasets -> projects -> organisations.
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

export async function listDatasets(
  organisationId: string,
  projectId: string,
  query: any,
) {
  await verifyProjectAccess(organisationId, projectId);

  const { limit, offset, page } = parsePagination(query);

  const condition = and(
    eq(datasets.projectId, projectId),
    isNull(datasets.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db.select().from(datasets).where(condition).limit(limit).offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(datasets)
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

export async function getDataset(
  organisationId: string,
  projectId: string,
  datasetId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [dataset] = await db
    .select()
    .from(datasets)
    .where(
      and(
        eq(datasets.id, datasetId),
        eq(datasets.projectId, projectId),
        isNull(datasets.deletedAt),
      ),
    )
    .limit(1);

  if (!dataset) {
    throw createError(404, 'Dataset not found');
  }

  return dataset;
}

export async function downloadDataset(
  organisationId: string,
  projectId: string,
  datasetId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [dataset] = await db
    .select()
    .from(datasets)
    .where(
      and(
        eq(datasets.id, datasetId),
        eq(datasets.projectId, projectId),
        isNull(datasets.deletedAt),
      ),
    )
    .limit(1);

  if (!dataset) {
    throw createError(404, 'Dataset not found');
  }

  // Return file metadata for the route handler to stream the file
  return {
    filePath: dataset.filePath,
    name: dataset.name,
    format: dataset.format,
    sizeBytes: dataset.sizeBytes,
  };
}

export async function deleteDataset(
  organisationId: string,
  projectId: string,
  datasetId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [dataset] = await db
    .update(datasets)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(datasets.id, datasetId),
        eq(datasets.projectId, projectId),
        isNull(datasets.deletedAt),
      ),
    )
    .returning();

  if (!dataset) {
    throw createError(404, 'Dataset not found');
  }

  return { success: true };
}
