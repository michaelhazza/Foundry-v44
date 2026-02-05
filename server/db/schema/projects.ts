import { pgTable, uuid, varchar, timestamp, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { organisations } from './organisations';
import { users } from './users';

export const projectStatusEnum = pgEnum('project_status', ['draft', 'active', 'archived']);

export const projects = pgTable('projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  organisationId: uuid('organisation_id').notNull().references(() => organisations.id),
  name: varchar('name', { length: 255 }).notNull(),
  status: projectStatusEnum('status').notNull().default('draft'),
  createdByUserId: uuid('created_by_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  orgNameIdx: uniqueIndex('idx_projects_org_name').on(table.organisationId, table.name, table.deletedAt),
  orgStatusIdx: index('idx_projects_org_status').on(table.organisationId, table.status, table.deletedAt),
  createdByIdx: index('idx_projects_created_by').on(table.createdByUserId, table.deletedAt),
}));
