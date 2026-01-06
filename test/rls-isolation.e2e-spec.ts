import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../src/database/schema';
import { AppModule } from '../src/app.module';
import { eq } from 'drizzle-orm';

describe('RLS Isolation (e2e)', () => {
  let app: INestApplication;
  let db: ReturnType<typeof drizzle>;
  let client: ReturnType<typeof postgres>;

  beforeAll(async () => {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is required');
    }

    client = postgres(connectionString);
    db = drizzle(client, { schema });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await client.end();
  });

  it('should enforce RLS at database level', async () => {
    // Create tenant A
    const [tenantA] = await db.insert(schema.tenants).values({ name: 'Tenant A' }).returning();

    // Create tenant B
    const [tenantB] = await db.insert(schema.tenants).values({ name: 'Tenant B' }).returning();

    // Insert invoice for tenant B (bypassing RLS as super admin)
    await client`SET LOCAL app.is_super_admin = 'true'`;
    await client`SET LOCAL app.current_org_id = ${tenantB.id}::uuid`;
    const [invoiceB] = await db
      .insert(schema.invoices)
      .values({
        tenantId: tenantB.id,
        amount: '100.00',
        currency: 'USD',
        status: 'open',
      })
      .returning();

    // Now try to read tenant B invoice as tenant A user (RLS should block)
    await client`SET LOCAL app.is_super_admin = 'false'`;
    await client`SET LOCAL app.current_org_id = ${tenantA.id}::uuid`;

    // This query should return 0 rows due to RLS
    const results = await db
      .select()
      .from(schema.invoices)
      .where(eq(schema.invoices.id, invoiceB.id));

    expect(results).toHaveLength(0);

    // Cleanup
    await client`SET LOCAL app.is_super_admin = 'true'`;
    await db.delete(schema.invoices).where(eq(schema.invoices.id, invoiceB.id));
    await db.delete(schema.tenants).where(eq(schema.tenants.id, tenantA.id));
    await db.delete(schema.tenants).where(eq(schema.tenants.id, tenantB.id));
  });
});

