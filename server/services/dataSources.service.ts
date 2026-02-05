import { db } from '../db/index.js';
import {
  dataSources,
  projects,
  fieldMappings,
  processingJobs,
  datasets,
} from '../db/schema/index.js';
import { eq, and, isNull, sql, inArray } from 'drizzle-orm';
import { env } from '../lib/env.js';
import { encrypt } from '../lib/encryption.js';
import fs from 'fs';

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

export async function listDataSources(
  organisationId: string,
  projectId: string,
  query: any,
) {
  await verifyProjectAccess(organisationId, projectId);

  const { limit, offset, page } = parsePagination(query);

  const condition = and(
    eq(dataSources.organisationId, organisationId),
    eq(dataSources.projectId, projectId),
    isNull(dataSources.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db.select().from(dataSources).where(condition).limit(limit).offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(dataSources)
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

export async function uploadDataSource(
  organisationId: string,
  projectId: string,
  userId: string,
  file: { path: string; originalname: string; mimetype: string; size: number },
  name: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  let filePath = file.path;

  // Encrypt file at rest if ENCRYPTION_KEY is configured
  if (env.ENCRYPTION_KEY) {
    const keyBuffer = Buffer.from(env.ENCRYPTION_KEY, 'hex');
    const fileData = fs.readFileSync(file.path);
    const encrypted = encrypt(fileData, keyBuffer);
    const encryptedPath = `${file.path}.enc`;
    fs.writeFileSync(encryptedPath, encrypted);
    fs.unlinkSync(file.path);
    filePath = encryptedPath;
  }

  // Set expiration to 30 days from now
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const [source] = await db
    .insert(dataSources)
    .values({
      organisationId,
      projectId,
      name: name || file.originalname,
      sourceType: 'fileUpload',
      status: 'ready',
      filePath,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      expiresAt,
      createdByUserId: userId,
    })
    .returning();

  return source;
}

export async function createApiConnection(
  organisationId: string,
  projectId: string,
  userId: string,
  name: string,
  provider: string,
  apiConfig: unknown,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [source] = await db
    .insert(dataSources)
    .values({
      organisationId,
      projectId,
      name,
      sourceType: 'apiConnection',
      status: 'pending',
      provider,
      apiConfig,
      apiConfigVersion: 1,
      createdByUserId: userId,
    })
    .returning();

  return source;
}

export async function getDataSource(
  organisationId: string,
  projectId: string,
  dataSourceId: string,
) {
  const [source] = await db
    .select()
    .from(dataSources)
    .where(
      and(
        eq(dataSources.id, dataSourceId),
        eq(dataSources.organisationId, organisationId),
        eq(dataSources.projectId, projectId),
        isNull(dataSources.deletedAt),
      ),
    )
    .limit(1);

  if (!source) {
    throw createError(404, 'Data source not found');
  }

  return source;
}

export async function updateDataSource(
  organisationId: string,
  projectId: string,
  dataSourceId: string,
  updates: { name?: string; status?: string; apiConfig?: unknown },
) {
  const [existing] = await db
    .select()
    .from(dataSources)
    .where(
      and(
        eq(dataSources.id, dataSourceId),
        eq(dataSources.organisationId, organisationId),
        eq(dataSources.projectId, projectId),
        isNull(dataSources.deletedAt),
      ),
    )
    .limit(1);

  if (!existing) {
    throw createError(404, 'Data source not found');
  }

  // Bump apiConfigVersion if apiConfig is being updated
  const setData: Record<string, unknown> = { ...updates, updatedAt: new Date() };
  if (updates.apiConfig !== undefined && existing.sourceType === 'apiConnection') {
    setData.apiConfigVersion = (existing.apiConfigVersion || 0) + 1;
  }

  const [source] = await db
    .update(dataSources)
    .set(setData)
    .where(
      and(
        eq(dataSources.id, dataSourceId),
        eq(dataSources.organisationId, organisationId),
        eq(dataSources.projectId, projectId),
        isNull(dataSources.deletedAt),
      ),
    )
    .returning();

  return source;
}

export async function deleteDataSource(
  organisationId: string,
  projectId: string,
  dataSourceId: string,
) {
  const [source] = await db
    .select()
    .from(dataSources)
    .where(
      and(
        eq(dataSources.id, dataSourceId),
        eq(dataSources.organisationId, organisationId),
        eq(dataSources.projectId, projectId),
        isNull(dataSources.deletedAt),
      ),
    )
    .limit(1);

  if (!source) {
    throw createError(404, 'Data source not found');
  }

  const now = new Date();

  await db.transaction(async (tx) => {
    // Cascade: dataSources -> fieldMappings (by dataSourceId)
    await tx
      .update(fieldMappings)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(fieldMappings.dataSourceId, dataSourceId),
          isNull(fieldMappings.deletedAt),
        ),
      );

    // Cascade: dataSources -> processingJobs (by dataSourceId) -> datasets (by processingJobId)
    // First, find the processing jobs that belong to this data source
    const affectedJobs = await tx
      .select({ id: processingJobs.id })
      .from(processingJobs)
      .where(
        and(
          eq(processingJobs.dataSourceId, dataSourceId),
          isNull(processingJobs.deletedAt),
        ),
      );

    // Cascade to datasets of those processing jobs
    if (affectedJobs.length > 0) {
      const jobIds = affectedJobs.map((j) => j.id);
      await tx
        .update(datasets)
        .set({ deletedAt: now, updatedAt: now })
        .where(
          and(
            inArray(datasets.processingJobId, jobIds),
            isNull(datasets.deletedAt),
          ),
        );
    }

    // Soft delete processing jobs
    await tx
      .update(processingJobs)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(processingJobs.dataSourceId, dataSourceId),
          isNull(processingJobs.deletedAt),
        ),
      );

    // Soft delete the data source itself
    await tx
      .update(dataSources)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(dataSources.id, dataSourceId));
  });

  return { success: true };
}
