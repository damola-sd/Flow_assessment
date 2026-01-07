import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../src/database/schema';
import { AppModule } from '../src/app.module';
import { eq, sql } from 'drizzle-orm';

describe('RLS Isolation (e2e)', () => {
  let app: INestApplication;
  let db: ReturnType<typeof drizzle>;
  let client: ReturnType<typeof postgres>;
  let adminClient: ReturnType<typeof postgres>;
  const TEST_USER = 'rls_test_user';

  beforeAll(async () => {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is required');
    }

    // Admin client for creating test user and setup
    adminClient = postgres(connectionString, { max: 1 });

    // Create test user (non-superuser, non-owner)
    try {
      await adminClient`DROP ROLE IF EXISTS ${adminClient(TEST_USER)}`;
    } catch (e) {
      // Ignore if role doesn't exist
    }
    await adminClient`CREATE ROLE ${adminClient(TEST_USER)} WITH LOGIN PASSWORD 'test_password'`;
    await adminClient`GRANT USAGE ON SCHEMA public TO ${adminClient(TEST_USER)}`;
    await adminClient`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${adminClient(TEST_USER)}`;
    await adminClient`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${adminClient(TEST_USER)}`;

    // Set default privileges for future tables
    await adminClient`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${adminClient(TEST_USER)}`;
    await adminClient`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${adminClient(TEST_USER)}`;

    // Create connection as test user
    const testConnectionString = connectionString.replace(
      /\/[^\/]+@/,
      `/${TEST_USER}:test_password@`,
    );

    // Use max: 1 to allow raw BEGIN/COMMIT transactions
    client = postgres(testConnectionString, { max: 1 });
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

    // Clean up test user
    try {
      await adminClient`DROP ROLE IF EXISTS ${adminClient(TEST_USER)}`;
    } catch (e) {
      // Ignore errors
    }
    await adminClient.end();
  });

  it('should enforce RLS at database level', async () => {
    // Create tenant A
    const [tenantA] = await db.insert(schema.tenants).values({ name: 'Tenant A' }).returning();

    // Create tenant B
    const [tenantB] = await db.insert(schema.tenants).values({ name: 'Tenant B' }).returning();

    // Insert invoice for tenant B (bypassing RLS as super admin)
    await client`BEGIN`;
    await client`SET LOCAL app.is_super_admin = 'true'`;
    await db.execute(sql.raw(`SET LOCAL app.current_org_id = '${String(tenantB.id)}'`));
    const [invoiceB] = await db
      .insert(schema.invoices)
      .values({
        tenantId: tenantB.id,
        amount: '100.00',
        currency: 'USD',
        status: 'open',
      })
      .returning();
    await client`COMMIT`;

    // Now try to read tenant B invoice as tenant A user (RLS should block)
    await client`BEGIN`;
    await client`SET LOCAL app.is_super_admin = 'false'`;
    await db.execute(sql.raw(`SET LOCAL app.current_org_id = '${String(tenantA.id)}'`));

    // This query should return 0 rows due to RLS
    const results = await db
      .select()
      .from(schema.invoices)
      .where(eq(schema.invoices.id, invoiceB.id));

    await client`COMMIT`;

    expect(results).toHaveLength(0);

    // Cleanup
    await client`BEGIN`;
    await client`SET LOCAL app.is_super_admin = 'true'`;
    await db.delete(schema.invoices).where(eq(schema.invoices.id, invoiceB.id));
    await client`COMMIT`;
    await db.delete(schema.tenants).where(eq(schema.tenants.id, tenantA.id));
    await db.delete(schema.tenants).where(eq(schema.tenants.id, tenantB.id));
  });
});
