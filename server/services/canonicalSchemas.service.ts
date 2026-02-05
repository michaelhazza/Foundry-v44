import { db } from '../db/index.js';
import { canonicalSchemas, fieldMappings, datasets } from '../db/schema/index.js';
import { eq, and, or, isNull, sql } from 'drizzle-orm';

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

export async function listCanonicalSchemas(organisationId: string, query: any) {
  const { limit, offset, page } = parsePagination(query);

  // Show both org-specific schemas and system-wide schemas
  const condition = and(
    or(
      eq(canonicalSchemas.organisationId, organisationId),
      eq(canonicalSchemas.isSystem, true),
    ),
    isNull(canonicalSchemas.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(canonicalSchemas)
      .where(condition)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(canonicalSchemas)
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

export async function createCanonicalSchema(
  organisationId: string,
  name: string,
  schemaDefinition: unknown,
) {
  const [schema] = await db
    .insert(canonicalSchemas)
    .values({
      organisationId,
      name,
      version: 1,
      schemaDefinition,
      schemaDefinitionVersion: 1,
      isSystem: false,
      isDefault: false,
    })
    .returning();

  return schema;
}

export async function getCanonicalSchema(
  organisationId: string,
  schemaId: string,
) {
  // Allow access to org-specific schemas and system schemas
  const [schema] = await db
    .select()
    .from(canonicalSchemas)
    .where(
      and(
        eq(canonicalSchemas.id, schemaId),
        or(
          eq(canonicalSchemas.organisationId, organisationId),
          eq(canonicalSchemas.isSystem, true),
        ),
        isNull(canonicalSchemas.deletedAt),
      ),
    )
    .limit(1);

  if (!schema) {
    throw createError(404, 'Canonical schema not found');
  }

  return schema;
}

export async function updateCanonicalSchema(
  organisationId: string,
  schemaId: string,
  updates: {
    name?: string;
    schemaDefinition?: unknown;
    isDefault?: boolean;
  },
) {
  // Verify schema belongs to this org (system schemas cannot be updated by tenants)
  const [existing] = await db
    .select()
    .from(canonicalSchemas)
    .where(
      and(
        eq(canonicalSchemas.id, schemaId),
        eq(canonicalSchemas.organisationId, organisationId),
        isNull(canonicalSchemas.deletedAt),
      ),
    )
    .limit(1);

  if (!existing) {
    throw createError(404, 'Canonical schema not found');
  }

  if (existing.isSystem) {
    throw createError(403, 'System schemas cannot be modified');
  }

  const result = await db.transaction(async (tx) => {
    // Handle isDefault singleton enforcement:
    // If setting isDefault=true, unset all others with same org+name first
    if (updates.isDefault === true) {
      await tx
        .update(canonicalSchemas)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(
          and(
            eq(canonicalSchemas.organisationId, organisationId),
            eq(canonicalSchemas.name, existing.name),
            isNull(canonicalSchemas.deletedAt),
          ),
        );
    }

    // Bump schemaDefinitionVersion if schemaDefinition is being updated
    const setData: Record<string, unknown> = {
      ...updates,
      updatedAt: new Date(),
    };
    if (updates.schemaDefinition !== undefined) {
      setData.schemaDefinitionVersion =
        (existing.schemaDefinitionVersion || 0) + 1;
    }

    const [updated] = await tx
      .update(canonicalSchemas)
      .set(setData)
      .where(
        and(
          eq(canonicalSchemas.id, schemaId),
          eq(canonicalSchemas.organisationId, organisationId),
          isNull(canonicalSchemas.deletedAt),
        ),
      )
      .returning();

    return updated;
  });

  return result;
}

export async function deleteCanonicalSchema(
  organisationId: string,
  schemaId: string,
) {
  const [schema] = await db
    .select()
    .from(canonicalSchemas)
    .where(
      and(
        eq(canonicalSchemas.id, schemaId),
        eq(canonicalSchemas.organisationId, organisationId),
        isNull(canonicalSchemas.deletedAt),
      ),
    )
    .limit(1);

  if (!schema) {
    throw createError(404, 'Canonical schema not found');
  }

  if (schema.isSystem) {
    throw createError(403, 'System schemas cannot be deleted');
  }

  const now = new Date();

  await db.transaction(async (tx) => {
    // Cascade: canonicalSchemas -> datasets (by canonicalSchemaId)
    await tx
      .update(datasets)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(datasets.canonicalSchemaId, schemaId),
          isNull(datasets.deletedAt),
        ),
      );

    // Cascade: canonicalSchemas -> fieldMappings (by canonicalSchemaId)
    await tx
      .update(fieldMappings)
      .set({ deletedAt: now, updatedAt: now })
      .where(
        and(
          eq(fieldMappings.canonicalSchemaId, schemaId),
          isNull(fieldMappings.deletedAt),
        ),
      );

    // Soft delete the schema itself
    await tx
      .update(canonicalSchemas)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(canonicalSchemas.id, schemaId));
  });

  return { success: true };
}
