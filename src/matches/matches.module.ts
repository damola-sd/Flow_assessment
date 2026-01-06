import { Module } from '@nestjs/common';
import { MatchesController } from './matches.controller';
import { MatchesService } from './matches.service';
import { MatchesResolver } from './matches.resolver';
import { PythonReconciliationClient } from './python-reconciliation.client';

@Module({
  controllers: [MatchesController],
  providers: [MatchesService, MatchesResolver, PythonReconciliationClient],
  exports: [MatchesService],
})
export class MatchesModule {}

