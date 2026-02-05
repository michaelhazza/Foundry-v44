import { env } from './env.js';

export const config = {
  port: parseInt(env.PORT, 10),
  apiPort: env.NODE_ENV === 'development' ? 3001 : parseInt(env.PORT, 10),
  isProduction: env.NODE_ENV === 'production',
  isDevelopment: env.NODE_ENV === 'development',
  appUrl: env.APP_URL,
  maxUploadSizeBytes: env.maxUploadSizeBytes,
  maxPageSize: 100,
  defaultPageSize: 20,
  jwt: {
    accessTokenExpiry: '15m',
    refreshTokenExpiry: '7d',
    refreshTokenExpiryMs: 7 * 24 * 60 * 60 * 1000,
  },
  bcryptCostFactor: 12,
  retentionDays: 30,
};
