import { db } from '../db/index.js';
import { sql } from 'drizzle-orm';

export async function checkHealth(): Promise<{
  status: string;
  timestamp: string;
  checks: {
    database: { status: string; latencyMs: number; error?: string };
  };
}> {
  const start = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    const latencyMs = Date.now() - start;
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      checks: {
        database: { status: 'healthy', latencyMs },
      },
    };
  } catch (error) {
    const latencyMs = Date.now() - start;
    return {
      status: 'degraded',
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: 'unhealthy',
          latencyMs,
          error: error instanceof Error ? error.message : String(error),
        },
      },
    };
  }
}
