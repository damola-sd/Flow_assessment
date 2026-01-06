import { pgTable, uuid, text, timestamp, numeric, boolean, jsonb, pgEnum, index, unique } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const invoiceStatusEnum = pgEnum('invoice_status', ['open', 'matched', 'paid']);
export const matchStatusEnum = pgEnum('match_status', ['proposed', 'confirmed', 'rejected']);

export const tenants = pgTable('tenants', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  createdAtIdx: index('tenants_created_at_idx').on(table.createdAt),
}));

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  email: text('email').notNull(),
  roles: text('roles').array().notNull().default(sql`ARRAY[]::text[]`),
  isSuperAdmin: boolean('is_super_admin').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  tenantIdIdx: index('users_tenant_id_idx').on(table.tenantId),
  emailIdx: index('users_email_idx').on(table.email),
}));

export const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  vendorId: text('vendor_id'),
  invoiceNumber: text('invoice_number'),
  amount: numeric('amount', { precision: 19, scale: 4 }).notNull(),
  currency: text('currency').notNull().default('USD'),
  invoiceDate: timestamp('invoice_date', { withTimezone: true }),
  description: text('description'),
  status: invoiceStatusEnum('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  tenantIdIdx: index('invoices_tenant_id_idx').on(table.tenantId),
  tenantIdStatusIdx: index('invoices_tenant_id_status_idx').on(table.tenantId, table.status),
  tenantIdCreatedAtIdx: index('invoices_tenant_id_created_at_idx').on(table.tenantId, table.createdAt),
}));

export const bankTransactions = pgTable('bank_transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  externalId: text('external_id'),
  postedAt: timestamp('posted_at', { withTimezone: true }).notNull(),
  amount: numeric('amount', { precision: 19, scale: 4 }).notNull(),
  currency: text('currency').notNull().default('USD'),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  tenantIdIdx: index('bank_transactions_tenant_id_idx').on(table.tenantId),
  tenantIdExternalIdIdx: index('bank_transactions_tenant_id_external_id_idx').on(table.tenantId, table.externalId),
  tenantIdPostedAtIdx: index('bank_transactions_tenant_id_posted_at_idx').on(table.tenantId, table.postedAt),
  uniqueTenantExternalId: unique('bank_transactions_tenant_external_unique').on(table.tenantId, table.externalId),
}));

export const matches = pgTable('matches', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  invoiceId: uuid('invoice_id').references(() => invoices.id).notNull(),
  bankTransactionId: uuid('bank_transaction_id').references(() => bankTransactions.id).notNull(),
  score: numeric('score', { precision: 5, scale: 2 }).notNull(),
  status: matchStatusEnum('status').notNull().default('proposed'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  tenantIdIdx: index('matches_tenant_id_idx').on(table.tenantId),
  tenantIdStatusIdx: index('matches_tenant_id_status_idx').on(table.tenantId, table.status),
  invoiceIdIdx: index('matches_invoice_id_idx').on(table.invoiceId),
  bankTransactionIdIdx: index('matches_bank_transaction_id_idx').on(table.bankTransactionId),
}));

export const idempotencyKeys = pgTable('idempotency_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id).notNull(),
  key: text('key').notNull(),
  payloadHash: text('payload_hash').notNull(),
  responseJson: jsonb('response_json').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  uniqueTenantKey: unique('idempotency_keys_tenant_key_unique').on(table.tenantId, table.key),
  tenantIdIdx: index('idempotency_keys_tenant_id_idx').on(table.tenantId),
}));

