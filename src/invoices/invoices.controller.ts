import { Controller, Get, Post, Delete, Param, Body, Query, Req } from '@nestjs/common';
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

@Controller('tenants/:tenantId/invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post()
  async create(@Param('tenantId') tenantId: string, @Body() body: unknown, @Req() req: Request) {
    const input = createInvoiceSchema.parse(body);
    return this.invoicesService.create(tenantId, input, req);
  }

  @Get()
  async findAll(@Param('tenantId') tenantId: string, @Query() query: unknown, @Req() req: Request) {
    const filters = invoiceFiltersSchema.parse(query);
    return this.invoicesService.findAll(tenantId, filters, undefined, undefined, req);
  }

  @Delete(':id')
  async delete(@Param('tenantId') tenantId: string, @Param('id') id: string, @Req() req: Request) {
    return this.invoicesService.delete(tenantId, id, req);
  }
}
