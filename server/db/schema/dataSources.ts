import { pgTable, uuid, varchar, timestamp, integer, json, pgEnum, index } from 'drizzle-orm/pg-core';
import { organisations } from './organisations';
import { projects } from './projects';
import { users } from './users';

export const sourceTypeEnum = pgEnum('source_type', ['fileUpload', 'apiConnection']);
export const dataSourceStatusEnum = pgEnum('data_source_status', ['pending', 'ready', 'error']);

export const dataSources = pgTable('data_sources', {
  id: uuid('id').primaryKey().defaultRandom(),
  organisationId: uuid('organisation_id').notNull().references(() => organisations.id),
  projectId: uuid('project_id').notNull().references(() => projects.id),
  name: varchar('name', { length: 255 }).notNull(),
  sourceType: sourceTypeEnum('source_type').notNull(),
  status: dataSourceStatusEnum('status').notNull().default('pending'),
  filePath: varchar('file_path', { length: 1024 }),
  mimeType: varchar('mime_type', { length: 255 }),
  sizeBytes: integer('size_bytes'),
  provider: varchar('provider', { length: 255 }),
  apiConfig: json('api_config'),
  apiConfigVersion: integer('api_config_version'),
  expiresAt: timestamp('expires_at'),
  createdByUserId: uuid('created_by_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  orgIdx: index('idx_datasources_org').on(table.organisationId, table.deletedAt),
  projectIdx: index('idx_datasources_project').on(table.projectId, table.deletedAt),
  projectStatusIdx: index('idx_datasources_project_status').on(table.projectId, table.status, table.deletedAt),
  expiresIdx: index('idx_datasources_expires').on(table.expiresAt, table.deletedAt),
  createdByIdx: index('idx_datasources_created_by').on(table.createdByUserId, table.deletedAt),
}));
