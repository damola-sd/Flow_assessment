import { Injectable, Inject, ConflictException } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { bankTransactions, idempotencyKeys } from '../database/schema';
import { z } from 'zod';
import { Request } from 'express';
import { createHash } from 'crypto';

const importTransactionItemSchema = z.object({
  externalId: z.string().optional(),
  postedAt: z.string().datetime(),
  amount: z.number(),
  currency: z.string().default('USD'),
  description: z.string().optional(),
});

const importBankTransactionsSchema = z.object({
  transactions: z.array(importTransactionItemSchema),
});

@Injectable()
export class BankTransactionsService {
  constructor(@Inject('DRIZZLE_DB') private db: any) {}

  async importTransactions(
    tenantId: string,
    input: z.infer<typeof importBankTransactionsSchema>,
    idempotencyKey: string,
    req: Request,
  ) {
    const db = req.db || this.db;
    const validated = importBankTransactionsSchema.parse(input);

    // Create stable hash of payload
    const payloadHash = createHash('sha256')
      .update(JSON.stringify(validated))
      .digest('hex');

    // Check idempotency
    const [existing] = await db
      .select()
      .from(idempotencyKeys)
      .where(and(eq(idempotencyKeys.tenantId, tenantId), eq(idempotencyKeys.key, idempotencyKey)));

    if (existing) {
      if (existing.payloadHash !== payloadHash) {
        throw new ConflictException('Idempotency key conflict: payload hash mismatch');
      }
      return {
        insertedCount: 0,
        returnedFromCache: true,
        ...existing.responseJson,
      };
    }

    // Insert transactions
    const inserted = await db
      .insert(bankTransactions)
      .values(
        validated.transactions.map((t) => ({
          tenantId,
          externalId: t.externalId,
          postedAt: new Date(t.postedAt),
          amount: t.amount.toString(),
          currency: t.currency,
          description: t.description,
        })),
      )
      .returning();

    const response = {
      insertedCount: inserted.length,
      returnedFromCache: false,
    };

    // Store idempotency key
    await db.insert(idempotencyKeys).values({
      tenantId,
      key: idempotencyKey,
      payloadHash,
      responseJson: response,
    });

    return response;
  }
}

