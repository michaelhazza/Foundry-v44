import { db } from '../db/index.js';
import { organisations, users } from '../db/schema/index.js';
import { eq, and, isNull } from 'drizzle-orm';
import {
  hashPassword,
  comparePassword,
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  type TokenPayload,
} from '../lib/auth.js';

function createError(status: number, message: string): Error & { status: number } {
  const error = new Error(message) as Error & { status: number };
  error.status = status;
  return error;
}

function stripPasswordHash(user: typeof users.$inferSelect) {
  const { passwordHash: _ph, ...rest } = user;
  return rest;
}

function buildTokens(payload: TokenPayload) {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}

export async function register(
  email: string,
  password: string,
  _name: string,
  organisationName: string,
) {
  const normalisedEmail = email.toLowerCase().trim();

  // Check for existing email (including soft-deleted to prevent re-registration collisions)
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalisedEmail))
    .limit(1);

  if (existingUser) {
    throw createError(409, 'Email already registered');
  }

  // Check for existing organisation name
  const [existingOrg] = await db
    .select()
    .from(organisations)
    .where(
      and(eq(organisations.name, organisationName), isNull(organisations.deletedAt)),
    )
    .limit(1);

  if (existingOrg) {
    throw createError(409, 'Organisation name already taken');
  }

  const passwordHash = await hashPassword(password);

  // Atomically create organisation + admin user
  const result = await db.transaction(async (tx) => {
    const [org] = await tx
      .insert(organisations)
      .values({ name: organisationName })
      .returning();

    const [user] = await tx
      .insert(users)
      .values({
        organisationId: org.id,
        email: normalisedEmail,
        passwordHash,
        role: 'admin',
      })
      .returning();

    return { org, user };
  });

  const payload: TokenPayload = {
    id: result.user.id,
    email: result.user.email,
    role: result.user.role,
    organisationId: result.user.organisationId,
  };

  const tokens = buildTokens(payload);

  return {
    user: stripPasswordHash(result.user),
    ...tokens,
  };
}

export async function login(email: string, password: string) {
  const normalisedEmail = email.toLowerCase().trim();

  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, normalisedEmail), isNull(users.deletedAt)))
    .limit(1);

  if (!user) {
    throw createError(401, 'Invalid email or password');
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw createError(401, 'Invalid email or password');
  }

  const payload: TokenPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    organisationId: user.organisationId,
  };

  const tokens = buildTokens(payload);

  return {
    user: stripPasswordHash(user),
    ...tokens,
  };
}

export async function logout(_userId: string) {
  // Stateless JWT: token expires naturally. No server-side invalidation needed.
  return { message: 'Logged out successfully' };
}

export async function refreshToken(token: string) {
  if (!token) {
    throw createError(400, 'Refresh token is required');
  }

  let payload: TokenPayload;
  try {
    payload = verifyToken(token);
  } catch {
    throw createError(401, 'Invalid or expired refresh token');
  }

  // Verify user still exists and is active
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, payload.id), isNull(users.deletedAt)))
    .limit(1);

  if (!user) {
    throw createError(401, 'User no longer exists');
  }

  // Issue rotated tokens with fresh user data (role may have changed)
  const freshPayload: TokenPayload = {
    id: user.id,
    email: user.email,
    role: user.role,
    organisationId: user.organisationId,
  };

  return buildTokens(freshPayload);
}

export async function getCurrentUser(userId: string) {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      organisationId: users.organisationId,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);

  if (!user) {
    throw createError(404, 'User not found');
  }

  return user;
}
