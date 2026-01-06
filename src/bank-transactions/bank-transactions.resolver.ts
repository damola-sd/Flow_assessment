import { Resolver, Mutation, Args, Context } from '@nestjs/graphql';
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

@Resolver('Mutation')
export class BankTransactionsResolver {
  constructor(private readonly bankTransactionsService: BankTransactionsService) {}

  @Mutation('importBankTransactions')
  async importBankTransactions(
    @Args('tenantId') tenantId: string,
    @Args('input') input: any,
    @Args('idempotencyKey') idempotencyKey: string,
    @Context() ctx: { req: Request },
  ) {
    const validated = importBankTransactionsSchema.parse(input);
    return this.bankTransactionsService.importTransactions(
      tenantId,
      validated,
      idempotencyKey,
      ctx.req,
    );
  }
}
