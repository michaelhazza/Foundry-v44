import { pgTable, uuid, varchar, timestamp, integer, json, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { users } from './users';

export const deIdentificationConfigs = pgTable('de_identification_configs', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id),
  name: varchar('name', { length: 255 }).notNull(),
  version: integer('version').notNull().default(1),
  rules: json('rules').notNull(),
  rulesVersion: integer('rules_version').notNull().default(1),
  createdByUserId: uuid('created_by_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  projectIdx: index('idx_deidconfigs_project').on(table.projectId, table.deletedAt),
  projectVersionIdx: uniqueIndex('idx_deidconfigs_project_version').on(table.projectId, table.name, table.version, table.deletedAt),
  createdByIdx: index('idx_deidconfigs_created_by').on(table.createdByUserId, table.deletedAt),
}));
