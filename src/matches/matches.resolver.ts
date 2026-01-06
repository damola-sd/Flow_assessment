import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { MatchesService } from './matches.service';
import { Request } from 'express';

@Resolver('Query')
@Resolver('Mutation')
export class MatchesResolver {
  constructor(private readonly matchesService: MatchesService) {}

  @Query('explainReconciliation')
  async explainReconciliation(
    @Args('tenantId') tenantId: string,
    @Args('invoiceId') invoiceId: string,
    @Args('transactionId') transactionId: string,
    @Context() ctx: { req: Request },
  ) {
    return this.matchesService.explainReconciliation(tenantId, invoiceId, transactionId, ctx.req);
  }

  @Mutation('reconcile')
  async reconcile(@Args('tenantId') tenantId: string, @Context() ctx: { req: Request }) {
    return this.matchesService.reconcile(tenantId, ctx.req);
  }

  @Mutation('confirmMatch')
  async confirmMatch(
    @Args('tenantId') tenantId: string,
    @Args('matchId') matchId: string,
    @Context() ctx: { req: Request },
  ) {
    return this.matchesService.confirmMatch(tenantId, matchId, ctx.req);
  }
}

