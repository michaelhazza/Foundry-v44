import { z } from 'zod';

const baseSchema = z.object({
  DATABASE_URL: z.string().startsWith('postgresql://'),
  JWT_SECRET: z.string().min(32),
  APP_URL: z.string().url().refine(url => !url.endsWith('/'), 'No trailing slash'),
  PORT: z.string().default('5000'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MAX_UPLOAD_SIZE_MB: z.string().default('50'),
});

const baseEnv = baseSchema.parse(process.env);

let ENCRYPTION_KEY: string | undefined;

if (process.env.ENCRYPTION_KEY) {
  if (process.env.ENCRYPTION_KEY.length !== 64) {
    throw new Error('ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes)');
  }
  ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
} else if (baseEnv.NODE_ENV === 'production') {
  throw new Error(
    'ENCRYPTION_KEY is required in production. ' +
    'Reason: GDPR compliance - source data containing PII must be encrypted at rest.'
  );
} else {
  console.warn(
    '[WARN] ENCRYPTION_KEY not set - source file encryption disabled. ' +
    'This is acceptable in development but MUST be set in production.'
  );
}

export const env = {
  ...baseEnv,
  ENCRYPTION_KEY,
  maxUploadSizeBytes: parseInt(baseEnv.MAX_UPLOAD_SIZE_MB, 10) * 1024 * 1024,
};

export type Env = typeof env;
