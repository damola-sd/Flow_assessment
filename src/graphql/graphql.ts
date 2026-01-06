
/*
 * -------------------------------------------------------
 * THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
 * -------------------------------------------------------
 */

/* tslint:disable */
/* eslint-disable */

export enum InvoiceStatus {
    MATCHED = "MATCHED",
    OPEN = "OPEN",
    PAID = "PAID"
}

export enum MatchStatus {
    CONFIRMED = "CONFIRMED",
    PROPOSED = "PROPOSED",
    REJECTED = "REJECTED"
}

export interface CreateInvoiceInput {
    amount: number;
    currency?: Nullable<string>;
    description?: Nullable<string>;
    invoiceDate?: Nullable<DateTime>;
    invoiceNumber?: Nullable<string>;
    status?: Nullable<InvoiceStatus>;
    vendorId?: Nullable<string>;
}

export interface CreateTenantInput {
    name: string;
}

export interface ImportBankTransactionItem {
    amount: number;
    currency?: Nullable<string>;
    description?: Nullable<string>;
    externalId?: Nullable<string>;
    postedAt: DateTime;
}

export interface ImportBankTransactionsInput {
    transactions: ImportBankTransactionItem[];
}

export interface InvoiceFiltersInput {
    endDate?: Nullable<DateTime>;
    maxAmount?: Nullable<number>;
    minAmount?: Nullable<number>;
    startDate?: Nullable<DateTime>;
    status?: Nullable<InvoiceStatus>;
    vendorId?: Nullable<string>;
}

export interface BankTransaction {
    amount: number;
    createdAt: DateTime;
    currency: string;
    description?: Nullable<string>;
    externalId?: Nullable<string>;
    id: string;
    postedAt: DateTime;
    tenantId: string;
}

export interface ExplainResult {
    factors: string[];
    score: number;
    summary: string;
}

export interface IdempotencyResult {
    insertedCount: number;
    returnedFromCache: boolean;
}

export interface Invoice {
    amount: number;
    createdAt: DateTime;
    currency: string;
    description?: Nullable<string>;
    id: string;
    invoiceDate?: Nullable<DateTime>;
    invoiceNumber?: Nullable<string>;
    status: InvoiceStatus;
    tenantId: string;
    vendorId?: Nullable<string>;
}

export interface MatchCandidate {
    bankTransactionId: string;
    createdAt: DateTime;
    id: string;
    invoiceId: string;
    score: number;
    status: MatchStatus;
    tenantId: string;
}

export interface IMutation {
    confirmMatch(matchId: string, tenantId: string): MatchCandidate | Promise<MatchCandidate>;
    createInvoice(input: CreateInvoiceInput, tenantId: string): Invoice | Promise<Invoice>;
    createTenant(input: CreateTenantInput): Tenant | Promise<Tenant>;
    deleteInvoice(invoiceId: string, tenantId: string): boolean | Promise<boolean>;
    importBankTransactions(idempotencyKey: string, input: ImportBankTransactionsInput, tenantId: string): IdempotencyResult | Promise<IdempotencyResult>;
    reconcile(tenantId: string): MatchCandidate[] | Promise<MatchCandidate[]>;
}

export interface IQuery {
    explainReconciliation(invoiceId: string, tenantId: string, transactionId: string): ExplainResult | Promise<ExplainResult>;
    invoices(filters: InvoiceFiltersInput, limit: number, offset: number, tenantId: string): Invoice[] | Promise<Invoice[]>;
    tenants(): Tenant[] | Promise<Tenant[]>;
}

export interface Tenant {
    createdAt: DateTime;
    id: string;
    name: string;
}

export interface User {
    createdAt: DateTime;
    email: string;
    id: string;
    isSuperAdmin: boolean;
    roles: string[];
    tenantId: string;
}

export type DateTime = any;
type Nullable<T> = T | null;
