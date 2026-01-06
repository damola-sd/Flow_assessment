import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface MatchCandidate {
  invoiceId: string;
  bankTransactionId: string;
  score: number;
  explanation: {
    summary: string;
    factors: string[];
  };
}

@Injectable()
export class PythonReconciliationClient {
  private readonly baseUrl: string;

  constructor(private configService: ConfigService) {
    this.baseUrl = this.configService.get<string>('PYTHON_SERVICE_URL') || 'http://localhost:8000/graphql';
  }

  async scoreCandidates(
    tenantId: string,
    invoices: any[],
    transactions: any[],
    topN: number = 10,
  ): Promise<MatchCandidate[]> {
    try {
      const query = `
        query ScoreCandidates($tenantId: ID!, $invoices: [InvoiceInput!]!, $transactions: [TransactionInput!]!, $topN: Int!) {
          scoreCandidates(tenantId: $tenantId, invoices: $invoices, transactions: $transactions, topN: $topN) {
            invoiceId
            bankTransactionId
            score
            explanation {
              summary
              factors
            }
          }
        }
      `;

      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          variables: {
            tenantId,
            invoices: invoices.map((inv) => ({
              id: inv.id,
              amount: parseFloat(inv.amount),
              currency: inv.currency,
              invoiceDate: inv.invoiceDate,
              description: inv.description,
            })),
            transactions: transactions.map((tx) => ({
              id: tx.id,
              amount: parseFloat(tx.amount),
              currency: tx.currency,
              postedAt: tx.postedAt,
              description: tx.description,
            })),
            topN,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Python service error: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.errors) {
        throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
      }

      return result.data.scoreCandidates;
    } catch (error) {
      console.error('Python reconciliation client error:', error);
      // Fallback to deterministic scoring
      return this.deterministicScoring(invoices, transactions, topN);
    }
  }

  private deterministicScoring(
    invoices: any[],
    transactions: any[],
    topN: number,
  ): MatchCandidate[] {
    const candidates: MatchCandidate[] = [];

    for (const invoice of invoices) {
      for (const transaction of transactions) {
        const score = this.calculateScore(invoice, transaction);
        if (score > 0) {
          candidates.push({
            invoiceId: invoice.id,
            bankTransactionId: transaction.id,
            score,
            explanation: {
              summary: this.generateSummary(invoice, transaction, score),
              factors: this.generateFactors(invoice, transaction),
            },
          });
        }
      }
    }

    return candidates
      .sort((a, b) => b.score - a.score)
      .slice(0, topN);
  }

  private calculateScore(invoice: any, transaction: any): number {
    let score = 0;

    // Exact amount match (strong)
    const invAmount = parseFloat(invoice.amount);
    const txAmount = parseFloat(transaction.amount);
    if (Math.abs(invAmount - txAmount) < 0.01) {
      score += 50;
    }

    // Date proximity within ±3 days
    if (invoice.invoiceDate && transaction.postedAt) {
      const invDate = new Date(invoice.invoiceDate);
      const txDate = new Date(transaction.postedAt);
      const daysDiff = Math.abs((txDate.getTime() - invDate.getTime()) / (1000 * 60 * 60 * 24));
      if (daysDiff <= 3) {
        score += 30 - daysDiff * 10;
      }
    }

    // Text similarity (simple contains check)
    if (invoice.description && transaction.description) {
      const invDesc = invoice.description.toLowerCase();
      const txDesc = transaction.description.toLowerCase();
      if (invDesc.includes(txDesc) || txDesc.includes(invDesc)) {
        score += 20;
      }
    }

    return Math.min(100, score);
  }

  private generateSummary(invoice: any, transaction: any, score: number): string {
    const factors = [];
    if (Math.abs(parseFloat(invoice.amount) - parseFloat(transaction.amount)) < 0.01) {
      factors.push('exact amount match');
    }
    if (invoice.invoiceDate && transaction.postedAt) {
      const daysDiff = Math.abs(
        (new Date(transaction.postedAt).getTime() - new Date(invoice.invoiceDate).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      if (daysDiff <= 3) {
        factors.push(`date proximity: ${Math.round(daysDiff)} days`);
      }
    }
    return `Match score: ${score.toFixed(1)}. ${factors.join(', ')}.`;
  }

  private generateFactors(invoice: any, transaction: any): string[] {
    const factors: string[] = [];
    if (Math.abs(parseFloat(invoice.amount) - parseFloat(transaction.amount)) < 0.01) {
      factors.push('Exact amount match');
    }
    if (invoice.invoiceDate && transaction.postedAt) {
      const daysDiff = Math.abs(
        (new Date(transaction.postedAt).getTime() - new Date(invoice.invoiceDate).getTime()) /
          (1000 * 60 * 60 * 24),
      );
      if (daysDiff <= 3) {
        factors.push(`Date within ${Math.round(daysDiff)} days`);
      }
    }
    if (invoice.description && transaction.description) {
      factors.push('Description similarity');
    }
    return factors;
  }
}

