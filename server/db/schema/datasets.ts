import { pgTable, uuid, varchar, timestamp, integer, json, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { processingJobs } from './processingJobs';
import { canonicalSchemas } from './canonicalSchemas';
import { users } from './users';

export const datasetFormatEnum = pgEnum('dataset_format', ['conversationalJsonl', 'qaPairs', 'structuredJson']);
export const retentionPolicyEnum = pgEnum('retention_policy', ['untilDeleted']);

export const datasets = pgTable('datasets', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id),
  processingJobId: uuid('processing_job_id').notNull().references(() => processingJobs.id),
  canonicalSchemaId: uuid('canonical_schema_id').notNull().references(() => canonicalSchemas.id),
  name: varchar('name', { length: 255 }).notNull(),
  format: datasetFormatEnum('format').notNull(),
  version: integer('version').notNull().default(1),
  filePath: varchar('file_path', { length: 1024 }).notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  recordCount: integer('record_count').notNull(),
  lineage: json('lineage').notNull(),
  retentionPolicy: retentionPolicyEnum('retention_policy').notNull().default('untilDeleted'),
  createdByUserId: uuid('created_by_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  projectIdx: index('idx_datasets_project').on(table.projectId, table.deletedAt),
  processingJobIdx: index('idx_datasets_processingjob').on(table.processingJobId, table.deletedAt),
  schemaIdx: index('idx_datasets_schema').on(table.canonicalSchemaId, table.deletedAt),
  projectVersionIdx: uniqueIndex('idx_datasets_project_version').on(table.projectId, table.name, table.version, table.deletedAt),
  createdByIdx: index('idx_datasets_created_by').on(table.createdByUserId, table.deletedAt),
}));
