import { db } from '../db/index.js';
import {
  processingJobs,
  projects,
  dataSources,
  fieldMappings,
  deIdentificationConfigs,
  datasets,
} from '../db/schema/index.js';
import { eq, and, isNull, sql, inArray } from 'drizzle-orm';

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
 * Indirect tenant scoping: processingJobs -> projects -> organisations.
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

export async function listProcessingJobs(
  organisationId: string,
  projectId: string,
  query: any,
) {
  await verifyProjectAccess(organisationId, projectId);

  const { limit, offset, page } = parsePagination(query);

  const condition = and(
    eq(processingJobs.projectId, projectId),
    isNull(processingJobs.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(processingJobs)
      .where(condition)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(processingJobs)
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

export async function createProcessingJob(
  organisationId: string,
  projectId: string,
  userId: string,
  dataSourceId: string,
  fieldMappingId: string,
  deIdentificationConfigId: string | null,
  outputFormat: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  // Verify data source exists in this project
  const [source] = await db
    .select()
    .from(dataSources)
    .where(
      and(
        eq(dataSources.id, dataSourceId),
        eq(dataSources.projectId, projectId),
        isNull(dataSources.deletedAt),
      ),
    )
    .limit(1);

  if (!source) {
    throw createError(404, 'Data source not found in this project');
  }

  // Verify field mapping exists in this project
  const [mapping] = await db
    .select()
    .from(fieldMappings)
    .where(
      and(
        eq(fieldMappings.id, fieldMappingId),
        eq(fieldMappings.projectId, projectId),
        isNull(fieldMappings.deletedAt),
      ),
    )
    .limit(1);

  if (!mapping) {
    throw createError(404, 'Field mapping not found in this project');
  }

  // Verify de-identification config if provided
  let deIdConfig = null;
  if (deIdentificationConfigId) {
    const [config] = await db
      .select()
      .from(deIdentificationConfigs)
      .where(
        and(
          eq(deIdentificationConfigs.id, deIdentificationConfigId),
          eq(deIdentificationConfigs.projectId, projectId),
          isNull(deIdentificationConfigs.deletedAt),
        ),
      )
      .limit(1);

    if (!config) {
      throw createError(
        404,
        'De-identification config not found in this project',
      );
    }
    deIdConfig = config;
  }

  // Build config snapshot with actual configuration data for reproducibility
  const configSnapshot = {
    dataSource: {
      id: source.id,
      name: source.name,
      sourceType: source.sourceType,
    },
    fieldMapping: {
      id: mapping.id,
      name: mapping.name,
      version: mapping.version,
      mappingConfig: mapping.mappingConfig,
      mappingConfigVersion: mapping.mappingConfigVersion,
      canonicalSchemaId: mapping.canonicalSchemaId,
    },
    deIdentificationConfig: deIdConfig
      ? {
          id: deIdConfig.id,
          name: deIdConfig.name,
          version: deIdConfig.version,
          rules: deIdConfig.rules,
          rulesVersion: deIdConfig.rulesVersion,
        }
      : null,
    outputFormat,
    snapshotTakenAt: new Date().toISOString(),
  };

  const [job] = await db
    .insert(processingJobs)
    .values({
      projectId,
      dataSourceId,
      status: 'pending',
      configSnapshot,
      triggeredBy: 'user',
      triggeredByUserId: userId,
    })
    .returning();

  return job;
}

export async function getProcessingJob(
  organisationId: string,
  projectId: string,
  jobId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [job] = await db
    .select()
    .from(processingJobs)
    .where(
      and(
        eq(processingJobs.id, jobId),
        eq(processingJobs.projectId, projectId),
        isNull(processingJobs.deletedAt),
      ),
    )
    .limit(1);

  if (!job) {
    throw createError(404, 'Processing job not found');
  }

  return job;
}

export async function cancelProcessingJob(
  organisationId: string,
  projectId: string,
  jobId: string,
) {
  await verifyProjectAccess(organisationId, projectId);

  const [job] = await db
    .select()
    .from(processingJobs)
    .where(
      and(
        eq(processingJobs.id, jobId),
        eq(processingJobs.projectId, projectId),
        isNull(processingJobs.deletedAt),
      ),
    )
    .limit(1);

  if (!job) {
    throw createError(404, 'Processing job not found');
  }

  if (job.status !== 'pending' && job.status !== 'processing') {
    throw createError(
      400,
      `Cannot cancel job with status '${job.status}'. Only pending or processing jobs can be cancelled.`,
    );
  }

  const now = new Date();

  const [updated] = await db
    .update(processingJobs)
    .set({ status: 'cancelled', updatedAt: now })
    .where(eq(processingJobs.id, jobId))
    .returning();

  return updated;
}
