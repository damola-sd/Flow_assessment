import { Controller, Get, Post, Param, Query, Req } from '@nestjs/common';
import { MatchesService } from './matches.service';
import { Request } from 'express';

@Controller('tenants/:tenantId')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Post('reconcile')
  async reconcile(@Param('tenantId') tenantId: string, @Req() req: Request) {
    return this.matchesService.reconcile(tenantId, req);
  }

  @Post('matches/:matchId/confirm')
  async confirmMatch(@Param('tenantId') tenantId: string, @Param('matchId') matchId: string, @Req() req: Request) {
    return this.matchesService.confirmMatch(tenantId, matchId, req);
  }

  @Get('reconcile/explain')
  async explain(
    @Param('tenantId') tenantId: string,
    @Query('invoice_id') invoiceId: string,
    @Query('transaction_id') transactionId: string,
    @Req() req: Request,
  ) {
    return this.matchesService.explainReconciliation(tenantId, invoiceId, transactionId, req);
  }
}

