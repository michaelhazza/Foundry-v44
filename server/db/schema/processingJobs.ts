import { pgTable, uuid, varchar, timestamp, integer, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { dataSources } from './dataSources';
import { users } from './users';

export const processingJobStatusEnum = pgEnum('processing_job_status', ['pending', 'processing', 'completed', 'failed', 'cancelled']);
export const triggeredByEnum = pgEnum('triggered_by', ['user', 'system', 'scheduler']);

export const processingJobs = pgTable('processing_jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id),
  dataSourceId: uuid('data_source_id').notNull().references(() => dataSources.id),
  status: processingJobStatusEnum('status').notNull().default('pending'),
  configSnapshot: json('config_snapshot').notNull(),
  triggeredBy: triggeredByEnum('triggered_by').notNull().default('user'),
  triggeredByUserId: uuid('triggered_by_user_id').references(() => users.id),
  recordCount: integer('record_count'),
  errorDetails: json('error_details'),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  projectIdx: index('idx_processingjobs_project').on(table.projectId, table.deletedAt),
  projectStatusIdx: index('idx_processingjobs_project_status').on(table.projectId, table.status, table.deletedAt),
  datasourceIdx: index('idx_processingjobs_datasource').on(table.dataSourceId, table.deletedAt),
  triggeredByIdx: index('idx_processingjobs_triggered_by').on(table.triggeredByUserId, table.deletedAt),
  startedIdx: index('idx_processingjobs_started').on(table.startedAt, table.status),
}));
