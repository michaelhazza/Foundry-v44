import { pgTable, uuid, varchar, timestamp, integer, json, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { dataSources } from './dataSources';
import { canonicalSchemas } from './canonicalSchemas';
import { users } from './users';

export const fieldMappings = pgTable('field_mappings', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id),
  dataSourceId: uuid('data_source_id').notNull().references(() => dataSources.id),
  canonicalSchemaId: uuid('canonical_schema_id').notNull().references(() => canonicalSchemas.id),
  name: varchar('name', { length: 255 }).notNull(),
  version: integer('version').notNull().default(1),
  mappingConfig: json('mapping_config').notNull(),
  mappingConfigVersion: integer('mapping_config_version').notNull().default(1),
  createdByUserId: uuid('created_by_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  projectIdx: index('idx_fieldmappings_project').on(table.projectId, table.deletedAt),
  datasourceIdx: index('idx_fieldmappings_datasource').on(table.dataSourceId, table.deletedAt),
  schemaIdx: index('idx_fieldmappings_schema').on(table.canonicalSchemaId, table.deletedAt),
  projectSourceVersionIdx: uniqueIndex('idx_fieldmappings_project_source_version').on(table.projectId, table.dataSourceId, table.canonicalSchemaId, table.version, table.deletedAt),
  createdByIdx: index('idx_fieldmappings_created_by').on(table.createdByUserId, table.deletedAt),
}));
