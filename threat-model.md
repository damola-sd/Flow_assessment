# Threat Model - Multi-Tenant Isolation

## Threat: Cross-Tenant Data Access (IDOR)

### Description
Users from Tenant A could potentially access data belonging to Tenant B by manipulating request parameters or IDs.

### Mitigations

1. **Application-Level Filtering**
   - All service methods require `tenantId` parameter
   - All database queries include `WHERE tenant_id = ?` filter
   - No direct ID-based lookups without tenant context

2. **Database-Level RLS**
   - PostgreSQL Row-Level Security enabled on all tenant-scoped tables
   - Policies enforce `tenant_id = current_setting('app.current_org_id')::uuid`
   - Super admin bypass only when `app.is_super_admin = 'true'`

3. **Request-Scoped Transactions**
   - RLS interceptor sets session variables per request:
     - `app.current_user_id`
     - `app.current_org_id`
     - `app.is_super_admin`
   - Transaction isolation ensures variables cannot leak between requests

4. **Authentication & Authorization**
   - JWT tokens include `tenantId` claim
   - AuthGuard validates and extracts tenant context
   - SuperAdminGuard restricts tenant creation to super admins

### Testing
- `test/rls-isolation.e2e-spec.ts` proves RLS blocks cross-tenant access at DB level
- E2E tests verify application-level filtering

## Threat: SQL Injection

### Mitigations
- Drizzle ORM uses parameterized queries
- No raw SQL string concatenation
- Input validation with Zod schemas

## Threat: JWT Token Manipulation

### Mitigations
- Tokens signed with `JWT_SECRET`
- AuthGuard validates signature and expiration
- Tenant ID extracted from token, not request parameters

## Threat: RLS Bypass

### Mitigations
- RLS bypass only possible when:
  - `NODE_ENV=development`
  - `ALLOW_RLS_BYPASS=true`
  - Explicit bypass code path (not in normal endpoints)
- Production deployments must not set bypass flags

## Threat: Idempotency Key Reuse

### Mitigations
- Idempotency keys scoped to tenant
- Payload hash verification prevents replay with different data
- Returns 409 Conflict on hash mismatch

