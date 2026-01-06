import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { InvoicesService } from './invoices.service';
import { Request } from 'express';
import { z } from 'zod';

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

type InvoiceFiltersInput = z.infer<typeof invoiceFiltersSchema>;

@Resolver('Query')
@Resolver('Mutation')
export class InvoicesResolver {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Query('invoices')
  async getInvoices(
    @Args('tenantId') tenantId: string,
    @Args('filters') filters: InvoiceFiltersInput,
    @Args('limit') limit: number,
    @Args('offset') offset: number,
    @Context() ctx: { req: Request },
  ) {
    const validatedFilters = invoiceFiltersSchema.parse(filters);
    return this.invoicesService.findAll(tenantId, validatedFilters, limit, offset, ctx.req);
  }

  @Mutation('createInvoice')
  async createInvoice(
    @Args('tenantId') tenantId: string,
    @Args('input') input: any,
    @Context() ctx: { req: Request },
  ) {
    const validated = createInvoiceSchema.parse(input);
    return this.invoicesService.create(tenantId, validated, ctx.req);
  }

  @Mutation('deleteInvoice')
  async deleteInvoice(
    @Args('tenantId') tenantId: string,
    @Args('invoiceId') invoiceId: string,
    @Context() ctx: { req: Request },
  ) {
    return this.invoicesService.delete(tenantId, invoiceId, ctx.req);
  }
}
