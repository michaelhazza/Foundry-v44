import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { env } from './env.js';
import { config } from './config.js';

export interface TokenPayload {
  id: string;
  email: string;
  role: string;
  organisationId: string;
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: config.jwt.accessTokenExpiry });
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: config.jwt.refreshTokenExpiry });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_SECRET) as TokenPayload;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, config.bcryptCostFactor);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
