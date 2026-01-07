# Flow Assessment - Multi-Tenant Invoice Reconciliation System

A NestJS + Python microservices application with schema-first GraphQL, PostgreSQL RLS, and strong multi-tenancy enforcement.

## Architecture

- **Node.js Service**: NestJS with schema-first GraphQL, REST APIs, Drizzle ORM
- **Python Service**: Strawberry GraphQL for reconciliation scoring
- **Database**: PostgreSQL with Row-Level Security (RLS)
- **Multi-tenancy**: Application-level + database-level (RLS) enforcement

## Prerequisites

- Node.js 20+
- Python 3.13+
- Docker & Docker Compose
- PostgreSQL 15+ (or use Docker Compose)

## Quick Start

### 1. Clone and Install

```bash
# Install Node dependencies
npm install

# Install Python dependencies
cd python-service
pip install -r requirements.txt
cd ..
```

### 2. Environment Setup

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

**Note**: If `.env.example` doesn't exist, you can create it from the template below or copy from `env.example` if that file exists.

Edit `.env` with your settings.

### 3. Database Setup

**⚠️ Important: Start PostgreSQL BEFORE running migrations**

```bash
# Step 1: Start PostgreSQL (via Docker Compose)
docker-compose up -d postgres

# Wait a few seconds for PostgreSQL to be ready, then verify connection
# You can check with: docker-compose ps postgres

# Step 2: Generate Drizzle migrations (creates migration files)
npm run db:generate

# Step 3: Run migrations (applies migrations to database)
npm run db:migrate

# Step 4: Apply RLS policies
psql $DATABASE_URL -f src/database/rls-migration.sql
```

**Troubleshooting**: If migrations fail with `ECONNREFUSED`, ensure PostgreSQL is running:

- Check: `docker-compose ps postgres`
- Start: `docker-compose up -d postgres`
- Verify DATABASE_URL in `.env` matches your PostgreSQL connection

### 4. Run Services

**Option A: Docker Compose (Recommended)**

```bash
docker-compose up
```

**Option B: Local Development**

```bash
# Terminal 1: Node service
npm run start:dev

# Terminal 2: Python service
cd python-service
uvicorn main:app --reload # Use python3 behind uvicorn if uvicorn is not in Path
```

### 5. Verify

- Node service: http://localhost:3000
- GraphQL Playground: http://localhost:3000/graphql
- Health check: http://localhost:3000/health
- Python service: http://localhost:8000/graphql

## Testing

```bash
# Type checking
npm run typecheck

# Unit tests
npm test

# E2E tests (including boot test)
npm run test:e2e

# Python tests
cd python-service
pytest
```

## Key Features

### Schema-First GraphQL

- GraphQL schema in `src/graphql/schema.graphql`
- Auto-generated TypeScript types in `src/graphql/graphql.ts`
- No decorator-based DTOs (avoids reflection issues)

### Multi-Tenancy

- **Application-level**: All queries filtered by `tenantId`
- **Database-level**: PostgreSQL RLS policies enforce isolation
- **Request-scoped transactions**: RLS variables set per request

### Idempotency

- Bank transaction imports support idempotency keys
- Header: `Idempotency-Key: <key>` for REST
- GraphQL arg: `idempotencyKey: String!`

## API Endpoints

### REST

- `POST /tenants` - Create tenant (super admin only)
- `GET /tenants` - List tenants
- `POST /tenants/:tenantId/invoices` - Create invoice
- `GET /tenants/:tenantId/invoices` - List invoices (with filters)
- `DELETE /tenants/:tenantId/invoices/:id` - Delete invoice
- `POST /tenants/:tenantId/bank-transactions/import` - Import transactions (idempotent)
- `POST /tenants/:tenantId/reconcile` - Run reconciliation
- `POST /tenants/:tenantId/matches/:matchId/confirm` - Confirm match
- `GET /tenants/:tenantId/reconcile/explain` - Explain match

### GraphQL

See `src/graphql/schema.graphql` for full schema.

## Authentication

JWT tokens required for all endpoints except `/health`.

Token payload:

```json
{
  "sub": "user-id",
  "tenantId": "tenant-id",
  "roles": ["user"],
  "isSuperAdmin": false
}
```

## Development

### Database Migrations

```bash
# Generate migration from schema changes
npm run db:generate

# Apply migrations
npm run db:migrate
```

### Seeding (Development)

Create a seed script to populate test data. See `runbook.md` for details.

## Troubleshooting

See `runbook.md` for common issues and solutions.

## Security

See `threat-model.md` for security considerations and mitigations.
