import { db } from '../db/index.js';
import { organisations } from '../db/schema/index.js';
import { eq, and, isNull } from 'drizzle-orm';

function createError(status: number, message: string): Error & { status: number } {
  const error = new Error(message) as Error & { status: number };
  error.status = status;
  return error;
}

export async function getOrganisation(organisationId: string) {
  const [org] = await db
    .select()
    .from(organisations)
    .where(
      and(eq(organisations.id, organisationId), isNull(organisations.deletedAt)),
    )
    .limit(1);

  if (!org) {
    throw createError(404, 'Organisation not found');
  }

  return org;
}

export async function updateOrganisation(
  organisationId: string,
  updates: { name?: string },
) {
  const [existing] = await db
    .select()
    .from(organisations)
    .where(
      and(eq(organisations.id, organisationId), isNull(organisations.deletedAt)),
    )
    .limit(1);

  if (!existing) {
    throw createError(404, 'Organisation not found');
  }

  // Check name uniqueness if name is being changed
  if (updates.name && updates.name !== existing.name) {
    const [duplicate] = await db
      .select()
      .from(organisations)
      .where(
        and(eq(organisations.name, updates.name), isNull(organisations.deletedAt)),
      )
      .limit(1);

    if (duplicate) {
      throw createError(409, 'Organisation name already taken');
    }
  }

  const [updated] = await db
    .update(organisations)
    .set({ ...updates, updatedAt: new Date() })
    .where(
      and(eq(organisations.id, organisationId), isNull(organisations.deletedAt)),
    )
    .returning();

  return updated;
}
