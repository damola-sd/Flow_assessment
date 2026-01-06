# Runbook - Common Operations & Troubleshooting

## Common Issues

### App Fails to Boot with GraphQL Errors

**Symptoms**: `@InputType`, `@ObjectType`, or reflection metadata errors

**Solution**: 
- Ensure schema-first GraphQL is configured (check `app.module.ts`)
- Verify `src/graphql/schema.graphql` exists
- Run `npm run build` to generate types
- Check `tsconfig.json` has `experimentalDecorators: true` and `emitDecoratorMetadata: true`

### Database Connection Errors

**Symptoms**: `DATABASE_URL is required` or connection refused

**Solution**:
- Verify `.env` file exists with `DATABASE_URL`
- Check PostgreSQL is running: `docker-compose ps postgres`
- Test connection: `psql $DATABASE_URL`

### RLS Policies Not Applied

**Symptoms**: Cross-tenant data visible

**Solution**:
```bash
psql $DATABASE_URL -f src/database/rls-migration.sql
```

Verify policies exist:
```sql
SELECT * FROM pg_policies WHERE tablename IN ('invoices', 'bank_transactions', 'matches');
```

### GraphQL Types Not Generated

**Symptoms**: Import errors for `src/graphql/graphql.ts`

**Solution**:
- Ensure schema file exists: `src/graphql/schema.graphql`
- Run `npm run build` (generates types during build)
- Check `app.module.ts` GraphQLModule configuration

## Database Operations

### Generate Migration

```bash
# After modifying src/database/schema.ts
npm run db:generate
```

### Apply Migrations

```bash
npm run db:migrate
```

### Reset Database (Development)

```bash
# Drop and recreate
docker-compose down -v
docker-compose up -d postgres
npm run db:migrate
psql $DATABASE_URL -f src/database/rls-migration.sql
```

### View Database Schema

```bash
npm run db:studio
```

## Seeding Test Data

Create `src/database/seed.ts`:

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import * as jwt from 'jsonwebtoken';

async function seed() {
  const client = postgres(process.env.DATABASE_URL!);
  const db = drizzle(client, { schema });

  // Create tenant
  const [tenant] = await db.insert(schema.tenants).values({ name: 'Test Tenant' }).returning();

  // Create user
  const [user] = await db.insert(schema.users).values({
    tenantId: tenant.id,
    email: 'test@example.com',
    roles: ['user'],
    isSuperAdmin: false,
  }).returning();

  // Generate JWT
  const token = jwt.sign(
    {
      sub: user.id,
      tenantId: tenant.id,
      roles: user.roles,
      isSuperAdmin: user.isSuperAdmin,
    },
    process.env.JWT_SECRET || 'dev-secret',
  );

  console.log('Test JWT:', token);
  console.log('Tenant ID:', tenant.id);
  console.log('User ID:', user.id);

  await client.end();
}

seed();
```

Run: `tsx src/database/seed.ts`

## Testing

### Run Boot Test

```bash
npm run test:e2e -- test/boot.e2e-spec.ts
```

### Run RLS Isolation Test

```bash
npm run test:e2e -- test/rls-isolation.e2e-spec.ts
```

### Type Checking

```bash
npm run typecheck
```

## Python Service

### Run Tests

```bash
cd python-service
pytest
```

### Run Alembic Migrations

```bash
cd python-service
alembic upgrade head
```

## Docker Compose

### Start All Services

```bash
docker-compose up
```

### Rebuild After Code Changes

```bash
docker-compose up --build
```

### View Logs

```bash
docker-compose logs -f node-service
docker-compose logs -f python-service
```

### Stop Services

```bash
docker-compose down
```

### Clean Volumes

```bash
docker-compose down -v
```

## Manual Verification Checklist

1. **App Boots**
   ```bash
   curl http://localhost:3000/health
   # Should return: {"status":"ok","timestamp":"..."}
   ```

2. **GraphQL Responds**
   ```bash
   curl -X POST http://localhost:3000/graphql \
     -H "Content-Type: application/json" \
     -d '{"query":"{ __typename }"}'
   # Should return: {"data":{"__typename":"Query"}}
   ```

3. **RLS Enforced**
   - Run `test/rls-isolation.e2e-spec.ts`
   - Should pass (proves cross-tenant access blocked)

4. **Type Generation**
   ```bash
   ls src/graphql/graphql.ts
   # File should exist with generated interfaces
   ```

5. **Python Service**
   ```bash
   curl http://localhost:8000/health
   # Should return: {"status":"ok"}
   ```

