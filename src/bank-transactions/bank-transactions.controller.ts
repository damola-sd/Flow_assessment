import { Controller, Post, Param, Body, Headers, Req } from '@nestjs/common';
import { BankTransactionsService } from './bank-transactions.service';
import { Request } from 'express';
import { z } from 'zod';

const importBankTransactionsSchema = z.object({
  transactions: z.array(
    z.object({
      externalId: z.string().optional(),
      postedAt: z.string().datetime(),
      amount: z.number(),
      currency: z.string().default('USD'),
      description: z.string().optional(),
    }),
  ),
});

@Controller('tenants/:tenantId/bank-transactions')
export class BankTransactionsController {
  constructor(private readonly bankTransactionsService: BankTransactionsService) {}

  @Post('import')
  async import(
    @Param('tenantId') tenantId: string,
    @Body() body: unknown,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: Request,
  ) {
    if (!idempotencyKey) {
      throw new Error('Idempotency-Key header is required');
    }
    const input = importBankTransactionsSchema.parse(body);
    return this.bankTransactionsService.importTransactions(tenantId, input, idempotencyKey, req);
  }
}

