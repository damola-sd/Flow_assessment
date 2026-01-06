import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { matches, invoices, bankTransactions } from '../database/schema';
import { Request } from 'express';
import { PythonReconciliationClient } from './python-reconciliation.client';

@Injectable()
export class MatchesService {
  constructor(
    @Inject('DRIZZLE_DB') private db: any,
    private pythonClient: PythonReconciliationClient,
  ) {}

  async reconcile(tenantId: string, req: Request) {
    const db = req.db || this.db;

    // Get open invoices
    const openInvoices = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.tenantId, tenantId), eq(invoices.status, 'open')));

    // Get unmatched transactions
    const allTransactions = await db
      .select()
      .from(bankTransactions)
      .where(eq(bankTransactions.tenantId, tenantId));

    // Get existing matches to exclude
    const existingMatches = await db
      .select()
      .from(matches)
      .where(eq(matches.tenantId, tenantId));

    const matchedTransactionIds = new Set(
      existingMatches.map((m: any) => m.bankTransactionId),
    );
    const unmatchedTransactions = allTransactions.filter(
      (tx: any) => !matchedTransactionIds.has(tx.id),
    );

    // Call Python service for scoring
    const candidates = await this.pythonClient.scoreCandidates(
      tenantId,
      openInvoices,
      unmatchedTransactions,
      50,
    );

    // Create match records
    const matchRecords = candidates.map((candidate) => ({
      tenantId,
      invoiceId: candidate.invoiceId,
      bankTransactionId: candidate.bankTransactionId,
      score: candidate.score.toString(),
      status: 'proposed' as const,
    }));

    if (matchRecords.length === 0) {
      return [];
    }

    const inserted = await db.insert(matches).values(matchRecords).returning();
    return inserted;
  }

  async confirmMatch(tenantId: string, matchId: string, req: Request) {
    const db = req.db || this.db;

    const [match] = await db
      .select()
      .from(matches)
      .where(and(eq(matches.id, matchId), eq(matches.tenantId, tenantId)));

    if (!match) {
      throw new NotFoundException(`Match with id ${matchId} not found`);
    }

    // Update match status
    const [updated] = await db
      .update(matches)
      .set({ status: 'confirmed' })
      .where(eq(matches.id, matchId))
      .returning();

    // Update invoice status
    await db
      .update(invoices)
      .set({ status: 'matched' })
      .where(eq(invoices.id, match.invoiceId));

    return updated;
  }

  async explainReconciliation(
    tenantId: string,
    invoiceId: string,
    transactionId: string,
    req: Request,
  ) {
    const db = req.db || this.db;

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, invoiceId), eq(invoices.tenantId, tenantId)));

    if (!invoice) {
      throw new NotFoundException(`Invoice with id ${invoiceId} not found`);
    }

    const [transaction] = await db
      .select()
      .from(bankTransactions)
      .where(and(eq(bankTransactions.id, transactionId), eq(bankTransactions.tenantId, tenantId)));

    if (!transaction) {
      throw new NotFoundException(`Transaction with id ${transactionId} not found`);
    }

    // Use Python client for explanation (with fallback)
    const candidates = await this.pythonClient.scoreCandidates(
      tenantId,
      [invoice],
      [transaction],
      1,
    );

    if (candidates.length === 0) {
      return {
        summary: 'No match found',
        factors: [],
        score: 0,
      };
    }

    const candidate = candidates[0];
    return {
      summary: candidate.explanation.summary,
      factors: candidate.explanation.factors,
      score: candidate.score,
    };
  }
}

