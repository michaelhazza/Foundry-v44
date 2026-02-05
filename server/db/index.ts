import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema/index.js';

const databaseUrl = process.env.DATABASE_URL!;
export const pool = new pg.Pool({ connectionString: databaseUrl });
export const db = drizzle(pool, { schema });
export type Database = typeof db;
