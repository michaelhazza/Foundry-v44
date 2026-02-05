import { db } from '../db/index.js';
import { users } from '../db/schema/index.js';
import { eq, and, isNull, sql } from 'drizzle-orm';
import { hashPassword } from '../lib/auth.js';
import crypto from 'crypto';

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

const userColumns = {
  id: users.id,
  email: users.email,
  role: users.role,
  organisationId: users.organisationId,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
} as const;

export async function listUsers(organisationId: string, query: any) {
  const { limit, offset, page } = parsePagination(query);

  const condition = and(
    eq(users.organisationId, organisationId),
    isNull(users.deletedAt),
  );

  const [rows, countResult] = await Promise.all([
    db
      .select(userColumns)
      .from(users)
      .where(condition)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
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

export async function inviteUser(
  organisationId: string,
  email: string,
  role: string,
) {
  const normalisedEmail = email.toLowerCase().trim();

  // Check globally unique email (including soft-deleted)
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalisedEmail))
    .limit(1);

  if (existing) {
    throw createError(409, 'Email already registered');
  }

  const tempPassword = crypto.randomBytes(16).toString('hex');
  const passwordHash = await hashPassword(tempPassword);

  const [user] = await db
    .insert(users)
    .values({
      organisationId,
      email: normalisedEmail,
      passwordHash,
      role: role as 'admin' | 'member',
    })
    .returning();

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    organisationId: user.organisationId,
    createdAt: user.createdAt,
    tempPassword,
  };
}

export async function getUser(organisationId: string, userId: string) {
  const [user] = await db
    .select(userColumns)
    .from(users)
    .where(
      and(
        eq(users.id, userId),
        eq(users.organisationId, organisationId),
        isNull(users.deletedAt),
      ),
    )
    .limit(1);

  if (!user) {
    throw createError(404, 'User not found');
  }

  return user;
}

export async function updateUser(
  organisationId: string,
  userId: string,
  requestingUserId: string,
  requestingUserRole: string,
  updates: { email?: string; role?: string; password?: string },
) {
  // Non-admins can only update themselves
  if (requestingUserId !== userId && requestingUserRole !== 'admin') {
    throw createError(403, 'Insufficient permissions');
  }

  // Only admins can change roles
  if (updates.role && requestingUserRole !== 'admin') {
    throw createError(403, 'Only admins can change user roles');
  }

  // Verify target user exists in organisation
  const [existing] = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.id, userId),
        eq(users.organisationId, organisationId),
        isNull(users.deletedAt),
      ),
    )
    .limit(1);

  if (!existing) {
    throw createError(404, 'User not found');
  }

  // Build update payload
  const updateData: Record<string, unknown> = { updatedAt: new Date() };

  if (updates.email) {
    const normalisedEmail = updates.email.toLowerCase().trim();
    // Check email uniqueness
    const [emailConflict] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalisedEmail))
      .limit(1);

    if (emailConflict && emailConflict.id !== userId) {
      throw createError(409, 'Email already in use');
    }
    updateData.email = normalisedEmail;
  }

  if (updates.role) {
    updateData.role = updates.role;
  }

  if (updates.password) {
    updateData.passwordHash = await hashPassword(updates.password);
  }

  const [updated] = await db
    .update(users)
    .set(updateData)
    .where(
      and(
        eq(users.id, userId),
        eq(users.organisationId, organisationId),
        isNull(users.deletedAt),
      ),
    )
    .returning();

  return {
    id: updated.id,
    email: updated.email,
    role: updated.role,
    organisationId: updated.organisationId,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  };
}

export async function deleteUser(organisationId: string, userId: string) {
  const [user] = await db
    .update(users)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(users.id, userId),
        eq(users.organisationId, organisationId),
        isNull(users.deletedAt),
      ),
    )
    .returning();

  if (!user) {
    throw createError(404, 'User not found');
  }

  return { success: true };
}
