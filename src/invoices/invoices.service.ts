import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq, and, gte, lte, sql } from 'drizzle-orm';
import { invoices } from '../database/schema';
import { z } from 'zod';
import { Request } from 'express';

const createInvoiceSchema = z.object({
  vendorId: z.string().optional(),
  invoiceNumber: z.string().optional(),
  amount: z.number().positive(),
  currency: z.string().default('USD'),
  invoiceDate: z
    .string()
    .datetime()
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
  description: z.string().optional(),
  status: z.enum(['open', 'matched', 'paid']).default('open'),
});

const invoiceFiltersSchema = z.object({
  status: z.enum(['open', 'matched', 'paid']).optional(),
  vendorId: z.string().optional(),
  startDate: z
    .string()
    .datetime()
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
  endDate: z
    .string()
    .datetime()
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
  minAmount: z.number().optional(),
  maxAmount: z.number().optional(),
});

@Injectable()
export class InvoicesService {
  constructor(@Inject('DRIZZLE_DB') private db: any) {}

  async create(tenantId: string, input: z.infer<typeof createInvoiceSchema>, req: Request) {
    const validated = createInvoiceSchema.parse(input);
    const db = req.db || this.db;
    const [invoice] = await db
      .insert(invoices)
      .values({
        ...validated,
        tenantId,
        amount: validated.amount.toString(),
      })
      .returning();
    return invoice;
  }

  async findAll(
    tenantId: string,
    filters: z.infer<typeof invoiceFiltersSchema> | undefined,
    limit: number | undefined,
    offset: number | undefined,
    req: Request,
  ) {
    const db = req.db || this.db;
    const validatedFilters = filters ? invoiceFiltersSchema.parse(filters) : {};

    let query = db.select().from(invoices).where(eq(invoices.tenantId, tenantId));

    const conditions = [eq(invoices.tenantId, tenantId)];

    if (validatedFilters.status) {
      conditions.push(eq(invoices.status, validatedFilters.status));
    }
    if (validatedFilters.vendorId) {
      conditions.push(eq(invoices.vendorId, validatedFilters.vendorId));
    }
    if (validatedFilters.startDate) {
      conditions.push(gte(invoices.invoiceDate, validatedFilters.startDate));
    }
    if (validatedFilters.endDate) {
      conditions.push(lte(invoices.invoiceDate, validatedFilters.endDate));
    }
    if (validatedFilters.minAmount !== undefined) {
      conditions.push(sql`${invoices.amount} >= ${validatedFilters.minAmount.toString()}`);
    }
    if (validatedFilters.maxAmount !== undefined) {
      conditions.push(sql`${invoices.amount} <= ${validatedFilters.maxAmount.toString()}`);
    }

    query = db
      .select()
      .from(invoices)
      .where(and(...conditions));

    if (limit) {
      query = query.limit(limit);
    }
    if (offset) {
      query = query.offset(offset);
    }

    return query;
  }

  async findById(tenantId: string, id: string, req: Request) {
    const db = req.db || this.db;
    const [invoice] = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, id), eq(invoices.tenantId, tenantId)));
    if (!invoice) {
      throw new NotFoundException(`Invoice with id ${id} not found`);
    }
    return invoice;
  }

  async delete(tenantId: string, id: string, req: Request) {
    const db = req.db || this.db;
    const [invoice] = await db
      .delete(invoices)
      .where(and(eq(invoices.id, id), eq(invoices.tenantId, tenantId)))
      .returning();
    if (!invoice) {
      throw new NotFoundException(`Invoice with id ${id} not found`);
    }
    return true;
  }
}
