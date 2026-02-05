import { pgTable, uuid, varchar, timestamp, integer, json, boolean, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { organisations } from './organisations';

export const canonicalSchemas = pgTable('canonical_schemas', {
  id: uuid('id').primaryKey().defaultRandom(),
  organisationId: uuid('organisation_id').references(() => organisations.id),
  name: varchar('name', { length: 255 }).notNull(),
  version: integer('version').notNull().default(1),
  schemaDefinition: json('schema_definition').notNull(),
  schemaDefinitionVersion: integer('schema_definition_version').notNull().default(1),
  isSystem: boolean('is_system').notNull().default(false),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  orgNameVersionIdx: uniqueIndex('idx_canonicalschemas_org_name_version').on(table.organisationId, table.name, table.version, table.deletedAt),
  orgIdx: index('idx_canonicalschemas_org').on(table.organisationId, table.deletedAt),
  systemIdx: index('idx_canonicalschemas_system').on(table.isSystem, table.deletedAt),
  orgNameDefaultIdx: index('idx_canonicalschemas_org_name_default').on(table.organisationId, table.name, table.isDefault, table.deletedAt),
}));
